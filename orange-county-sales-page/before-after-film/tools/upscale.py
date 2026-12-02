"""4x upscale of one image with Real-ESRGAN (x4plus).
   ~/filmtools/bin/python tools/upscale.py in.jpg out.png
CPU only here: fine for photos and single frames, too slow for whole clips."""
import os, sys, torch, numpy as np
from PIL import Image
from spandrel import ModelLoader

weights = os.path.expanduser(os.environ.get('ESRGAN_WEIGHTS', '~/filmtools/models/RealESRGAN_x4plus.pth'))
model = ModelLoader().load_from_file(weights).eval()
img = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype('float32') / 255
x = torch.from_numpy(img).permute(2, 0, 1)[None]
with torch.no_grad():
    y = model(x).clamp(0, 1)[0].permute(1, 2, 0).numpy()
Image.fromarray((y * 255).round().astype('uint8')).save(sys.argv[2])
print('wrote', sys.argv[2])
