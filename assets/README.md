# Assets

Both implementations retain the original 100 ms sine WAVs. Active files `tone_low_40ms.wav` and `tone_high_40ms.wav` use the first 1764 samples of the corresponding 44.1 kHz mono 16-bit PCM sources at 440 and 880 Hz. Both edges have a 220-sample half-cosine taper. This keeps the same nominal duration at all SOAs, including 50 ms, when the browser stops playback at the stage boundary. Verify audibility and physical onset on the acquisition device.
