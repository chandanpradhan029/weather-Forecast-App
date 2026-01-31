# Weather Forecast App

A responsive weather application that shows current conditions and 5-day forecasts. Built with JavaScript, HTML, and Tailwind CSS.

## Features

**Search & Location**
- Search any city worldwide
- Auto-detect your current location
- View last 5 searched cities

**Weather Display**
- Current temperature, humidity, wind speed, pressure, and visibility
- 5-day forecast with detailed cards
- Toggle between °C and °F
- Weather icons and dynamic backgrounds

**Smart Alerts**
- Extreme temperature warnings (>40°C or <-10°C)
- Friendly error messages
- Loading indicators

**Design**
- Responsive for desktop, tablet, and mobile
- Background changes with weather (rain animations, snow effects, etc.)
- Clean, modern interface

## Getting Started

**What You Need**
- A web browser
- OpenWeatherMap API key (free)

**Setup Steps**

1. Get your free API key from [OpenWeatherMap](https://openweathermap.org/api)

2. Open `app.js` and add your key on line 18:
   ```javascript
   const API_KEY = 'paste_your_key_here';
   ```

3. Run the app:
   - Double-click `index.html`, or
   - Use a live server vs code extension

That's it! Start searching for weather.

## How It Works

**Tech Stack**
- JavaScript (ES6+) for functionality
- Tailwind CSS + custom CSS for styling
- OpenWeatherMap API for weather data
- LocalStorage for recent searches

**What Makes It Special**
- Changes background based on weather (rain drops for rainy days, snowfall for snow, etc.)
- Works on desktop, tablet, and phone
- Stores your recent searches
- No annoying popup alerts - all errors show nicely on screen

## Troubleshooting


## Project Files

```
weather-app/
├── index.html          # Main page
├── styles.css          # Custom styling
├── app.js              # All the logic
└── README.md           # This file
```

---
