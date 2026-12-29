# Hardware evidence
| Model | Evidence | Enabled |
| --- | --- | --- |
| ASUS TUF Gaming F15 FX506HC_FX506HC | Local Linux Mint 22.3, x86_64, 6.14.0-37-generic. Brightness read as 3, maximum 3. Temporary mode 0 at Normal produced steady cyan, confirmed visually by the owner. | Static, Breathing, Color cycle and Flash (Normal only), brightness 0–3 and optional experimental flag editor when their attributes match |
| Other DMI strings | No model evidence | Diagnostics only |

Vendor must match `ASUSTeK COMPUTER INC.`. The [Linux 6.14 driver](https://github.com/torvalds/linux/blob/v6.14/drivers/platform/x86/asus-wmi.c) implements two write-only attributes under `/sys/class/leds/asus::kbd_backlight/`. Both corresponding index files were read locally. The directory also contained brightness_hw_changed, brightness and max_brightness. The controlled test used the installed temporary helper. Brightness read back 3 → 2 → 3 and was left at 3. The helper accepted `0 0 0 180 255 1` and the owner observed steady #00B4FF. The color name describes the requested RGB value. No colorimeter or driver readback was involved. No BIOS or behavior writes were issued.

## FX506HC animations

The [FX506 family entry](https://github.com/OpenGamingCollective/asusctl/blob/main/rog-aura/data/aura_support.ron#L146-L153) and [asusctl identifiers](https://github.com/OpenGamingCollective/asusctl/blob/main/rog-aura/src/builtin_modes.rs) supplied candidates. The owner started each test individually and reported the following observations in Mint. Each test used temporary command 0, RGB 0 180 255 and Normal speed (1), with a maximum of 15 seconds before returning to mode 0 cyan. Brightness stayed at 2 of 3.

| Mode | Physical observation | App support |
| --- | --- | --- |
| 1 | Cyan faded in and out | Breathing |
| 2 | All keys cycled through multiple colors together | Color cycle, no manual color control |
| 3 | Steady cyan, no wave seen | Rejected, even though the driver accepted the command |
| 10 | Cyan flashed on and off | Flash at Normal only, with confirmation |

Slow and Fast for modes 1 and 2 use the documented kernel speed inputs. Their visual timing has not been measured. Preview timing is illustrative. The helper rejects firmware saves for every animated mode. The driver cannot read back the running animation.

- kbd_rgb_mode accepts cmd, mode, red, green, blue and speed. Command 0 selects B3 and 1 selects B4 (BIOS save). Speeds 0/1/2 map to E1/EB/F5. Visual speed changes in mode 0 have not been established. The driver remaps 9 and values ≥12 to 10. The helper rejects all modes outside 0, 1, 2 and 10 before writing.
- kbd_rgb_state packs boot, awake, sleep and keyboard into bits 1, 3, 5 and 7 respectively. The driver uses 0xbd, shifts a nonzero command's bit 2 by eight, and shifts the flags by sixteen. We send only command zero. Persistence and visible behavior remain unverified. These flags are draft values, never detected defaults.

Use [the manual checklist](TESTING.md) to record new evidence. No automatic probing of effects or numeric mode exploration. Review the [upstream driver](https://code.googlesource.com/linux/torvalds/linux/+/master/drivers/platform/x86/asus-wmi.c) again when porting to another kernel.
