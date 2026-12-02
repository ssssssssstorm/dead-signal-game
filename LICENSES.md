# Third-party assets

Everything else in the game (sprites, tiles, music, the other sounds) is generated in code and belongs to the project.

## Gunshot sounds — `sfx/guns/*.ogg` and `sfx/guns/*.mp3`

Source: **The Free Firearm Sound Library**, "Prepared SFX Library"
- Page: https://opengameart.org/content/the-free-firearm-sound-library (also http://freefirearmsfx.com)
- Authors: Ben Jaszczak, Brian Nelson, Kevin Heras, Matthew Nanney (submitted to OpenGameArt by bart)
- License: **CC0 1.0 (public domain dedication)** — stated on the page: "Our team holds CC0 NO RIGHTS RESERVED for this library. It may be used without royalty or credit … for any application, personal or professional." Checked 2 Dec 2026.

Each file is a single shot cut from the original WAV (96 kHz stereo), converted to mono 44.1 kHz Ogg Vorbis, faded out and peak-normalised to −1 dBFS with ffmpeg. The muffled variants have a low-pass filter applied. Every file also exists as an MP3 duplicate (same name, `.mp3`, made from the Ogg with LAME VBR q2) for old iPhones whose Safari cannot play Ogg Vorbis; the game picks the format with `canPlayType` and falls back to the other one if loading fails.

| File | Original recording | Used for |
|---|---|---|
| pistol_a.ogg | 1911 / A_42P.wav (.45, near) | player pistol |
| pistol_b.ogg | Walther PPQ / X_39P.wav (9 mm, near) | player pistol |
| rifle_a.ogg | AR-15 / D_32P.wav (5.56, near) | player assault rifle |
| rifle_b.ogg | AK-47 / C_28P.wav (7.62×39, near) | player assault rifle |
| heavy_a.ogg | Tikka T3 / W_29P.wav (.30-06, near) | «Double Damage» rifle |
| heavy_b.ogg | Mosin Nagant / M_21P.wav (7.62×54, near) | «Double Damage» rifle |
| turret.ogg | PPSh / P_30P.wav, band-limited 180–3200 Hz | base auto-turret |
| enemy_a.ogg | SKS / U_14P.wav, low-pass 1300 Hz | enemy shots (muffled) |
| enemy_b.ogg | 1911 / A_42P.wav, low-pass 1100 Hz | enemy shots (muffled) |
