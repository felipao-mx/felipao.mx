# felipao.mx

My personal page: a short intro and links, over Iztaccíhuatl and Popocatépetl seen from Mexico City.

Plain HTML, CSS and JavaScript, with no build step. Served by GitHub Pages at https://felipao.mx.

The sky follows the real sun over Mexico City: day, sunrise, sunset and night change by themselves, and a small clock at the top shows the time in Mexico City.

The landscape also follows the real weather in Mexico City (clouds, fog, rain, storms), from [Open-Meteo](https://open-meteo.com/), which is free and needs no key. If it does not answer, the page shows the normal sky.

The moon has its real phase, and it only shows at night while it is over the horizon in Mexico City. Both are calculated from the date, with no service.

Test a mode with `?theme=day|night` (this turns the automatic change off) and `?lang=es|en`. Test a moment of the day with `?time=18:15` (Mexico City time), for example `06:45` and `07:15` for sunrise, `17:45` and `18:15` for sunset. Test the weather with `?weather=clear|cloudy|thin|overcast|fog|drizzle|rain|downpour|storm`. You can combine them: `?weather=storm&time=22:00`. Test the moon with `?moon=7&theme=night`: days after new moon, from 0 to 29 (0 new, 7 half, 15 full).
