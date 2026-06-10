import os
from PIL import Image

def make_transparent(image_path):
    try:
        img = Image.open(image_path)
        img = img.convert("RGBA")
        datas = img.getdata()

        newData = []
        for item in datas:
            # Change all white (also shades of white)
            # to transparent
            if item[0] > 230 and item[1] > 230 and item[2] > 230:
                newData.append((255, 255, 255, 0))
            else:
                newData.append(item)

        img.putdata(newData)
        img.save(image_path, "PNG")
        print(f"Processed: {image_path}")
    except Exception as e:
        print(f"Error processing {image_path}: {e}")

assets = [
    "assets/clothing/item1.png",
    "assets/clothing/item2.png",
    "assets/thumbnails/item1.png",
    "assets/thumbnails/item2.png"
]

for asset in assets:
    if os.path.exists(asset):
        make_transparent(asset)
    else:
        print(f"Missing: {asset}")
