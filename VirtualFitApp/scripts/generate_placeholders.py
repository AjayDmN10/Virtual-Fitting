import os
from PIL import Image, ImageDraw

def create_shirt_image(color, filename):
    # Create a 400x500 image with transparent background
    img = Image.new('RGBA', (400, 500), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    
    # Draw a basic t-shirt shape
    # Neck
    draw.ellipse([150, 0, 250, 80], fill=(0,0,0,0), outline=None)
    # Shoulders and torso
    draw.polygon([
        (100, 40), (300, 40), # Shoulders
        (380, 150), (320, 200), # Right sleeve
        (300, 120), (300, 480), # Right side
        (100, 480), (100, 120), # Left side
        (80, 200), (20, 150)  # Left sleeve
    ], fill=color)
    
    # Save full size
    clothing_path = f"../assets/clothing/{filename}"
    img.save(clothing_path)
    
    # Save thumbnail (80x80)
    thumb = img.resize((80, 80))
    thumb_path = f"../assets/thumbnails/{filename}"
    thumb.save(thumb_path)
    print(f"Generated {filename}")

if __name__ == "__main__":
    os.makedirs("../assets/clothing", exist_ok=True)
    os.makedirs("../assets/thumbnails", exist_ok=True)
    create_shirt_image((30, 30, 30, 255), "black_tshirt.png")
    create_shirt_image((200, 50, 50, 255), "red_tshirt.png")
    create_shirt_image((50, 50, 200, 255), "blue_tshirt.png")
