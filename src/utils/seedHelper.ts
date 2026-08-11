import { HikeInput } from '../types/hike';
import { ObservationInput } from '../types/observation';

export interface SeedData {
  hike: HikeInput;
  observations: ObservationInput[];
}

export const getSampleHikes = (): SeedData[] => [
  {
    hike: {
      name: "Hoan Kiem Lake Morning Walk",
      location: "Hoan Kiem District, Hanoi",
      date: "2025-03-15",
      parkingAvailable: true,
      lengthKm: 2.5,
      difficulty: "Easy",
      description: "A peaceful morning walk around Hoan Kiem Lake. Scenic views of Turtle Tower and Ngoc Son Temple. Very popular with locals doing Tai Chi.",
      customField1: "Best time: 6:00 - 8:00 AM",
      customField2: "Bring water and sunscreen",
      latitude: 21.0285,
      longitude: 105.8516,
      estimatedDurationMin: 30,
      actualDurationMin: 35,
      weatherCondition: "Sunny",
      weatherNotes: "Clear sky, 26°C, light breeze.",
      trailRating: 5,
      trailNotes: "Excellent paved path all the way around. Clean and well-maintained.",
      isSynced: false
    },
    observations: [
      { hikeId: 0, title: "Sunrise at Turtle Tower", obsTime: "06:15", comment: "Golden light reflecting off the lake. About 50 locals doing Tai Chi on the east bank.", stepCount: 842, temperatureCelsius: 24.5 },
      { hikeId: 0, title: "Ngoc Son Temple", obsTime: "07:00", comment: "Crossed the red Huc Bridge to visit the temple. Beautiful lotus decorations.", stepCount: 2100, temperatureCelsius: 26.0 },
      { hikeId: 0, title: "Street food breakfast stop", obsTime: "07:45", comment: "Banh mi and iced coffee at a corner stall near the south end. Delicious!", stepCount: 3500, temperatureCelsius: 27.2 }
    ]
  },
  {
    hike: {
      name: "Ba Vi Peak Trail",
      location: "Ba Vi National Park, Ha Noi",
      date: "2025-04-20",
      parkingAvailable: true,
      lengthKm: 8.0,
      difficulty: "Moderate",
      description: "A forest trail climbing through dense subtropical forest to the French-era ruins at 1,227m. Misty conditions at the top with views across the Red River Delta.",
      customField1: "Entry fee: 60,000 VND",
      customField2: "Slippery in rain — wear grip shoes",
      latitude: 21.0694,
      longitude: 105.3637,
      estimatedDurationMin: 125,
      actualDurationMin: 140,
      weatherCondition: "Partly Cloudy",
      weatherNotes: "Cool 18°C at summit, misty.",
      trailRating: 4,
      trailNotes: "Good trail markings. Stone steps at final climb.",
      isSynced: false
    },
    observations: [
      { hikeId: 0, title: "Trailhead gate", obsTime: "08:00", comment: "Paid entry fee. First 2km through mature eucalyptus forest — good shade.", stepCount: 0, temperatureCelsius: 22.0 },
      { hikeId: 0, title: "First viewpoint at 800m", obsTime: "09:30", comment: "Cleared forest line — views across the valley to Hanoi. Cool 18.5°C.", stepCount: 6200, temperatureCelsius: 18.5 },
      { hikeId: 0, title: "French-era ruins", obsTime: "11:00", comment: "Eerie stone ruins of French resort at summit. Thick mist rolling in.", stepCount: 11800, temperatureCelsius: 15.0 }
    ]
  },
  {
    hike: {
      name: "Fansipan Base to Summit",
      location: "Sapa, Lao Cai Province",
      date: "2025-05-10",
      parkingAvailable: true,
      lengthKm: 19.0,
      difficulty: "Hard",
      description: "The legendary Roof of Indochina at 3,143m. Two-day trek through bamboo forest, alpine meadows and rocky summit.",
      customField1: "Overnight camp required",
      customField2: "Book guide in advance",
      latitude: 22.3036,
      longitude: 103.7763,
      estimatedDurationMin: 364,
      actualDurationMin: 420,
      weatherCondition: "Cloudy",
      weatherNotes: "Cloud cover all day, 8°C at summit.",
      trailRating: 3,
      trailNotes: "Trail quality drops above 2800m — loose rocks.",
      isSynced: false
    },
    observations: [
      { hikeId: 0, title: "Tram Cat Cat departure", obsTime: "05:30", comment: "Started before dawn. Cool 14°C. Head torches needed for first 30 minutes.", stepCount: 0, temperatureCelsius: 14.0 },
      { hikeId: 0, title: "Camp 2 overnight", obsTime: "16:00", comment: "Reached camp at 2,800m. Temperature dropped sharply after sunset.", stepCount: 24000, temperatureCelsius: 9.0 },
      { hikeId: 0, title: "Summit! 3143m", obsTime: "07:30", comment: "Reached roof of Indochina! Photo at the summit marker.", stepCount: 32000, temperatureCelsius: 8.0 }
    ]
  },
  {
    hike: {
      name: "Ta Nang – Phan Dung 3-Day Trek",
      location: "Binh Thuan / Lam Dong",
      date: "2025-06-05",
      parkingAvailable: false,
      lengthKm: 42.0,
      difficulty: "Expert",
      description: "Vietnam's most challenging multi-day wilderness trek. Crosses pine forests, grasslands and river crossings.",
      customField1: "Full camping kit required",
      customField2: "GPS essential — trail not marked",
      latitude: 11.6834,
      longitude: 108.1231,
      estimatedDurationMin: 720,
      actualDurationMin: 720,
      weatherCondition: "Sunny",
      weatherNotes: "Hot 34°C in open grasslands.",
      trailRating: 2,
      trailNotes: "No formal trail — requires navigation skills.",
      isSynced: false
    },
    observations: [
      { hikeId: 0, title: "Pine forest entry", obsTime: "06:00", comment: "Entered pine forest at dawn. Ancient trees over 200 years old.", stepCount: 0, temperatureCelsius: 20.0 },
      { hikeId: 0, title: "River crossing", obsTime: "10:30", comment: "Waist-deep crossing. Took 25 mins to get everyone across safely with ropes.", stepCount: 12000, temperatureCelsius: 25.0 },
      { hikeId: 0, title: "Open grassland plateau", obsTime: "14:00", comment: "Highland savanna with rolling golden grass as far as eye can see.", stepCount: 28000, temperatureCelsius: 34.0 }
    ]
  }
];
