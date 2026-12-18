"""Generate an Apple Liquid Glass style icon for ShardClear (by NullShard)."""
from pathlib import Path
import math
from PIL import Image, ImageDraw, ImageFilter


def squircle_mask(size: int, margin: int, power: float = 4.6) -> Image.Image:
    mask = Image.new("L", (size, size), 0)
    px = mask.load()
    cx = (size - 1) / 2.0
    cy = (size - 1) / 2.0
    radius = (size / 2.0) - margin
    for y in range(size):
        dy = abs(y - cy) / radius
        if dy > 1.04:
            continue
        dy_p = dy ** power
        for x in range(size):
            dx = abs(x - cx) / radius
            if dx > 1.04:
                continue
            val = (dx ** power) + dy_p
            if val <= 0.985:
                px[x, y] = 255
            elif val <= 1.015:
                alpha = int(255 * max(0.0, min(1.0, (1.015 - val) / 0.03)))
                px[x, y] = alpha
    return mask


def main() -> None:
    hi = 1024  # supersampled 2x of 512, or direct 1024 with anti-aliased masks
    out_size = 1024
    margin = 74

    canvas = Image.new("RGBA", (hi, hi), (0, 0, 0, 0))
    mask = squircle_mask(hi, margin, power=4.6)

    # Soft exterior shadow under squircle
    shadow = Image.new("RGBA", (hi, hi), (0, 0, 0, 0))
    shadow_shape = Image.new("RGBA", (hi, hi), (15, 23, 42, 42))
    shadow.paste(shadow_shape, (0, 14), mask)
    shadow = shadow.filter(ImageFilter.GaussianBlur(radius=24))
    canvas = Image.alpha_composite(canvas, shadow)

    # Base liquid glass gradient fill (cool alabaster -> soft ice pearl)
    bg = Image.new("RGBA", (hi, hi), (0, 0, 0, 0))
    bg_px = bg.load()
    for y in range(hi):
        t_y = y / (hi - 1)
        for x in range(hi):
            t_x = x / (hi - 1)
            # Subtle diagonal daylight illumination
            diag = 0.65 * t_y + 0.35 * t_x
            r = int(250 - diag * 24)
            g = int(252 - diag * 18)
            b = int(255 - diag * 6)
            bg_px[x, y] = (r, g, b, 255)

    # Soft radial light bloom top-left
    bloom = Image.new("RGBA", (hi, hi), (0, 0, 0, 0))
    bloom_draw = ImageDraw.Draw(bloom)
    bloom_draw.ellipse((110, 80, 680, 650), fill=(255, 255, 255, 195))
    bloom_draw.ellipse((340, 380, 940, 960), fill=(196, 222, 252, 115))
    bloom = bloom.filter(ImageFilter.GaussianBlur(radius=110))
    bg = Image.alpha_composite(bg, bloom)

    # Clip base to squircle
    clipped_bg = Image.new("RGBA", (hi, hi), (0, 0, 0, 0))
    clipped_bg.paste(bg, (0, 0), mask)
    canvas = Image.alpha_composite(canvas, clipped_bg)

    # Specular outer rim inside squircle
    inner_mask = squircle_mask(hi, margin + 5, power=4.6)
    rim_ring = Image.new("L", (hi, hi), 0)
    m_px = mask.load()
    im_px = inner_mask.load()
    r_px = rim_ring.load()
    for y in range(hi):
        for x in range(hi):
            diff = max(0, m_px[x, y] - im_px[x, y])
            if diff > 0:
                # Brighter top-left, subtle bottom-right
                fade = max(0.28, 1.0 - 0.65 * ((x + y) / (2.0 * hi)))
                r_px[x, y] = int(diff * fade)

    rim_layer = Image.new("RGBA", (hi, hi), (255, 255, 255, 235))
    rim_comp = Image.new("RGBA", (hi, hi), (0, 0, 0, 0))
    rim_comp.paste(rim_layer, (0, 0), rim_ring)
    canvas = Image.alpha_composite(canvas, rim_comp)

    # Center crystalline NullShard / ShardClear prism emblem (drawn on 2x overlay then downsampled)
    ov_size = 2048
    ov = Image.new("RGBA", (ov_size, ov_size), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)

    cx, cy = ov_size // 2, ov_size // 2

    # Soft ambient aura behind prism
    aura = Image.new("RGBA", (ov_size, ov_size), (0, 0, 0, 0))
    ad = ImageDraw.Draw(aura)
    ad.ellipse((cx - 480, cy - 420, cx + 480, cy + 480), fill=(0, 113, 227, 46))
    aura = aura.filter(ImageFilter.GaussianBlur(radius=120))
    ov = Image.alpha_composite(ov, aura)
    d = ImageDraw.Draw(ov)

    # Main primary crystal shard (faceted diamond-prism tilted slightly for dynamism)
    # Left dark sapphire facet
    left_facet = [
        (cx, cy - 520),
        (cx - 340, cy + 20),
        (cx, cy + 520),
        (cx - 28, cy - 20),
    ]
    d.polygon(left_facet, fill=(10, 96, 206, 245))

    # Right luminous azure glass facet
    right_facet = [
        (cx, cy - 520),
        (cx + 340, cy + 20),
        (cx, cy + 520),
        (cx - 28, cy - 20),
    ]
    d.polygon(right_facet, fill=(56, 158, 250, 232))

    # Upper-left frosted glass refraction highlight
    top_highlight = [
        (cx, cy - 520),
        (cx - 340, cy + 20),
        (cx - 28, cy - 20),
    ]
    d.polygon(top_highlight, fill=(125, 198, 255, 120))

    # Inner translucent liquid-glass prism overlay (offset shard representing clearing/purifying wave)
    glass_shard = [
        (cx + 120, cy - 310),
        (cx + 420, cy + 120),
        (cx + 95, cy + 440),
        (cx - 110, cy + 110),
    ]
    d.polygon(glass_shard, fill=(255, 255, 255, 148), outline=(255, 255, 255, 235))

    # Crisp specular ridge line along central spine
    d.line([(cx, cy - 510), (cx - 26, cy - 20), (cx, cy + 510)], fill=(255, 255, 255, 210), width=10)
    d.line([(cx - 332, cy + 20), (cx - 26, cy - 20), (cx + 332, cy + 20)], fill=(255, 255, 255, 130), width=6)

    # Small crisp diamond glint (clean/spark accent, minimal)
    gx, gy = cx - 230, cy - 280
    gr = 56
    glint = [
        (gx, gy - gr),
        (gx + gr * 0.28, gy - gr * 0.28),
        (gx + gr, gy),
        (gx + gr * 0.28, gy + gr * 0.28),
        (gx, gy + gr),
        (gx - gr * 0.28, gy + gr * 0.28),
        (gx - gr, gy),
        (gx - gr * 0.28, gy - gr * 0.28),
    ]
    d.polygon(glint, fill=(255, 255, 255, 240))

    ov_small = ov.resize((out_size, out_size), Image.Resampling.LANCZOS)
    final = Image.alpha_composite(canvas, ov_small)

    out_path = Path(__file__).resolve().parent.parent / "src-tauri" / "icons" / "app-icon.png"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    final.save(out_path, "PNG")
    print(f"Generated {out_path} ({final.size[0]}x{final.size[1]})")


if __name__ == "__main__":
    main()
