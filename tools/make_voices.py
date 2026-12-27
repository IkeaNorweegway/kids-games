"""Records the spoken lines for the games into shared/voices.js and games/zoo/voices.js.

Setup (once):  uv venv --python 3.12 .venv-voice && uv pip install --python .venv-voice/bin/python kokoro-onnx numpy
Run:           .venv-voice/bin/python tools/make_voices.py            records only the lines that have no clip yet
               .venv-voice/bin/python tools/make_voices.py ph_s w_sun records these again, after changing them here
Models:        ~/kokoro-tts/models (kokoro-v1.0.onnx, voices-v1.0.bin).  Also needs ffmpeg.

No names of real people go in here: this repo is public.
"""
import base64, json, os, subprocess, sys
from concurrent.futures import ProcessPoolExecutor

import letter_sounds

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODELS = os.path.expanduser('~/kokoro-tts/models')
VOICE, SPEED = 'af_heart', 0.88

# the word said with each letter once it is found (x is heard at the end)
KEY = dict(a='apple', b='bear', c='cat', d='dog', e='egg', f='fish', g='goat', h='hat', i='insect', j='juice', k='key', l='lion', m='moon', n='nose', o='octopus',
           p='pig', q='queen', r='rabbit', s='sun', t='turtle', u='umbrella', v='violin', w='whale', x='fox', y='yo-yo', z='zebra')
WORDS = '''sun sock sandwich moon mouse monkey milk tiger turtle tent tomato bear ball banana bus fish frog fox fire pig panda pizza
penguin cat car corn carrot cow key kite dog duck door dolphin hat horse house hippo lion leaf lemon ladybug rabbit rainbow rocket
robot nose nut goat guitar gorilla whale watermelon zebra violin van volcano apple ant alligator octopus egg elephant umbrella
insect juice queen yo-yo bed bat bug cup pen web map box bag leg rat hen sheep rooster bee snake owl'''.split()
# animal sounds as someone would act them out, in phonemes
ANIMAL_SOUNDS = {
    'cow': 'mˈuːːː, mˈuːːː!', 'dog': 'wˈʊf wˈʊf, wˈʊf wˈʊf!', 'cat': 'miːˈaʊ, miːˈaʊ!', 'duck': 'kwˈæk, kwˈæk, kwˈæk!', 'pig': 'ˈɔɪŋk, ˈɔɪŋk, ˈɔɪŋk!',
    'sheep': 'bˈæːːː, bˈæːːː!', 'horse': 'nˈeɪːː, nˈeɪːː!', 'rooster': 'kˈɑːk ɐ dˈuːdəl dˈuːː!', 'lion': 'ɹˈɔːːɹ, ɹˈɔːːɹ!', 'frog': 'ɹˈɪbɪt, ɹˈɪbɪt!',
    'bee': 'bˈʌzːːː, bˈʌzːːː!', 'snake': 'hˈɪsːːː, hˈɪsːːː!', 'mouse': 'skwˈiːk, skwˈiːk, skwˈiːk!', 'owl': 'hˈuː hˈuːː, hˈuː hˈuːː!',
}
NUMBERS = 'zero one two three four five six seven eight nine ten'.split()
PROMPTS = {
    'p_first': 'Which one starts with this sound?', 'p_build': 'Make the word.', 'p_next': 'What comes next?', 'p_gap': 'Which one is missing?', 'p_gap2': 'Two are missing! What goes in the shiny box?', 'p_grow': 'Look how it grows! Which one is missing?',
    'p_sort': 'Put the ones that go together in the same basket.', 'p_odd': 'Which one is different?', 'p_match': 'Find two that go together.',
    'p_listen': 'Listen!', 'p_turn': 'Now you play it!', 'p_follow': 'Follow the light!', 'yes': 'Yes!', 'done': 'You did it!', 'try': 'Good try! Try again.',
}
# Maze It: who looks for what (the same pairs as in games/mazes/core.js)
MAZES = dict(koala='balloon', panda='bamboo', butterfly='sunflower', owl='moon', robot='battery', octopus='shell', goat='flag', penguin='snowflake',
             frog='flower', whale='waves', hedgehog='mushroom', dinosaur='volcano', crab='beach', unicorn='rainbow', dragon='crown', rocket='planet')
ZOO = {
    'start': 'Oh no! The animals got out! Who will be the zoo keeper?', 'pick': 'Who do you want to be?',
    'go': 'Tap an animal to pick it up.', 'goto': 'Take it to the shiny cage.', 'try': 'Good try! Try again.',
    'win': 'Hooray! You did it! All the animals are home. You are a great zoo keeper!',
}


def jobs():
    out = []
    out += [('shared', 'ph_' + k, w + '.', 'letter') for k, w in letter_sounds.WORDS.items()]
    out.append(('shared', 'ph_c', letter_sounds.WORDS['k'] + '.', 'letter'))
    out += [('shared', 'w_' + w, w + '.', False) for w in KEY.values()]
    out += [('shared', 'w_' + w, w + '.', False) for w in WORDS]
    out += [('shared', 'an_' + k, t, 'phonemes') for k, t in ANIMAL_SOUNDS.items()]
    out += [('shared', f'n_{i}', t + '.', False) for i, t in enumerate(NUMBERS)]
    out += [('shared', k, t, False) for k, t in PROMPTS.items()]
    out += [('shared', 'mz_' + a, f'Help the {a} find the {b}.', False) for a, b in MAZES.items()]
    out += [('zoo', k, t, False) for k, t in ZOO.items()]
    return list({(j[0], j[1]): j for j in out}.values())


tts = None
# A short clip on its own comes out with a stray "uh" in front ("uh-sun"). Said after a sentence it is clean, so every line is
# recorded after this one and cut out at the pause between them.
LEAD = 'Here is the next word. '


def speak(text, phonemes=False, speed=SPEED):
    global tts
    import numpy as np
    if tts is None:
        import onnxruntime as ort
        from kokoro_onnx import Kokoro
        so = ort.SessionOptions(); so.intra_op_num_threads = 2
        tts = Kokoro.from_session(ort.InferenceSession(os.path.join(MODELS, 'kokoro-v1.0.onnx'), so, providers=['CPUExecutionProvider']), os.path.join(MODELS, 'voices-v1.0.bin'))
    say = lambda t: tts.tokenizer.phonemize(t, 'en-us')
    audio, sr = tts._create_audio(say(LEAD) + ' ' + (text if phonemes else say(text)), tts.get_voice_style(VOICE), speed)
    a = np.asarray(audio, dtype=np.float32).ravel()
    step = 120
    quiet = [float(np.sqrt((a[i:i + 240] ** 2).mean())) < 0.012 * float(np.abs(a).max()) for i in range(0, len(a) - 240, step)]
    best, run = (0, 0), 0                      # the first long pause after the lead (it ends 1.2 to 2.2 s in)
    for i, q in enumerate(quiet + [False]):
        if q: run += 1; continue
        if run > best[0] and 1.2 < i * step / sr < 2.4: best = (run, i)
        run = 0
    if best[0] * step / sr < 0.1: raise RuntimeError(f'no clear pause before {text!r}')
    a = a[best[1] * step - int(0.03 * sr):]
    end = len(a) - int(np.argmax(np.abs(a[::-1]) > 0.01 * np.abs(a).max()))
    return a[:min(len(a), end + int(0.06 * sr))], sr


def record(job):
    import numpy as np
    where, key, text, how = job
    audio, sr = speak(text, how == 'phonemes', 0.7 if how == 'letter' else SPEED)
    if how == 'letter': audio = letter_sounds.cut(key[3:].replace('c', 'k'), audio)
    audio = np.asarray(audio, dtype=np.float32)
    audio = audio * (0.8 / max(1e-4, float(np.abs(audio).max())))      # same loudness for every clip
    mp3 = subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', 'pipe:0', '-codec:a', 'libmp3lame', '-b:a', '40k', '-f', 'mp3', 'pipe:1'],
                         input=audio.astype('<f4').tobytes(), stdout=subprocess.PIPE, check=True).stdout
    return where, key, 'data:audio/mpeg;base64,' + base64.b64encode(mp3).decode()


def write(path, clips):
    with open(os.path.join(ROOT, path), 'w') as f:
        f.write('window.VOICES = ' + json.dumps(clips, sort_keys=True, indent=0) + ';\n')
    print(path, len(clips), 'clips')


def load(path):
    return json.loads(open(path).read().split('=', 1)[1].strip().rstrip(';'))


if __name__ == '__main__':
    again = set(sys.argv[1:])
    # the zoo's animal and adding lines (got_, let_, add_ ...) came from its first version and are kept as they are
    shared, zoo = [load(p) if os.path.exists(p) else {} for p in (os.path.join(ROOT, 'shared/voices.js'), os.path.join(ROOT, 'games/zoo/voices.js'))]
    todo = [j for j in jobs() if j[1] in again or j[1] not in (shared if j[0] == 'shared' else zoo)]
    print(len(todo), 'to record')
    with ProcessPoolExecutor(2) as pool:
        for where, key, clip in pool.map(record, todo, chunksize=4):
            (shared if where == 'shared' else zoo)[key] = clip
    write('shared/voices.js', shared)
    write('games/zoo/voices.js', zoo)
