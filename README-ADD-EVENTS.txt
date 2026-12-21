HOW TO ADD NEW EVENTS
1. Inside the "events" folder make a new folder, e.g.   14.Science Fair 2026
   (the number at the start decides the order; put the event's photos and videos inside)
   Photos: .jpg .png .webp      Videos: .mp4 .webm   (they play in file-name order: 1.jpg, 2.mp4, 3.jpg ...)
2. Optional: add a text file "info.txt" in that folder:
      title: Science Fair 2026
      short: Science Fair        (short label on the map)
      tag: 2026                  (small line under the title)
3. Double-click update.bat  (needs Node.js)  -> it rebuilds data.js
4. Refresh index.html. Done.
To change order: rename the folder numbers.

VOICEOVER FOR AN EVENT (optional)
Put a file called  voice.mp3  inside that event's folder (voice.wav or voice.m4a also work).
Example:  events/14.Science Fair 2026/voice.mp3
It starts together with the event, pauses when you pause, and stops when the event ends or you skip.
(If the voice is longer than the photos, the last photo stays until the voice finishes.
 To cut the voice instead, open app.js and change  WAIT_FOR_VOICE = true  to  false.)
Do not forget to run update.bat after adding a voice file.

BACKGROUND MUSIC
Put any nasheed / ambient track at  assets/audio/bg.mp3  (use music you have the rights to).
If there is no file, the page plays a soft built-in Arabic-style (Hijaz) melody.
The music gets quieter by itself while a voiceover or an event video is playing.

BACKGROUND VIDEO (optional)
Put a looping video at  assets/video/bg.mp4  (no sound needed; 1080p or 720p, H.264, about 10-30 MB is ideal).
It plays softly behind the map and the slideshow. If the file is not there, the normal painted background is used.
