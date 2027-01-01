"""Place the four Sound key samples at the same frames used by render.py."""
import json, wave, array, random
from pathlib import Path
random.seed(41)
root=Path(__file__).parent
mix = array.array('h',[0]) * (816*800)
for frame,key in json.loads((root/'timing.json').read_text()):
    name = {'space':'space','123':'mode','?':'soft'}.get(key,random.choice(['tap','soft','tap']))
    with wave.open(str(root/(name+'.wav')),'rb') as audio:
        assert audio.getframerate()==48000
        samples = array.array('h', audio.readframes(audio.getnframes()))
    rate = random.uniform(.91,1.06) * (.79 if key in ['123','space'] else .92)
    gain = random.uniform(.66,.93)
    for i in range(int((len(samples)-1)/rate)):
        t=i*rate
        j=int(t)
        mix[frame*800+i]=int(gain*(samples[j]+(samples[j+1]-samples[j])*(t-j)))
with wave.open(str(root/'typing.wav'),'wb') as out:
    out.setparams((1,2,48000,0,'NONE',''))
    out.writeframes(mix.tobytes())
