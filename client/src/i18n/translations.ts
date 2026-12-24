import { AppLanguage } from "@/types/enum";

export { AppLanguage };

export const TRANSLATIONS: Record<AppLanguage, Record<string, string>> = {
  [AppLanguage.EN]: {
    "app.tagline": "Personal Nutrition Studio",
    "app.footer":
      "Bangladeshi & home-cooked meal calorie tracking with portion precision.",
    "nav.dashboard": "Nutrition Overview",
    "nav.body": "Body & Architecture",
    "nav.workouts": "Workouts & Burn",
    "nav.profile": "Profile & Goal",
    "nav.admin.monitor": "System Monitor",
    "nav.admin.users": "Users",
    "nav.admin.foods": "Foods",
    "nav.admin.requests": "Requests",
    "nav.admin.exercises": "Workouts",
    "nav.admin.settings": "Settings",
    "nav.admin.profile": "Profile",
    "nav.logout": "Sign Out",
    "nav.language": "Language",
    "lang.en": "English",
    "lang.bn": "বাংলা",
    "theme.light": "Light",
    "theme.dark": "Dark",
    "theme.system": "System",
    "theme.active": "Active",
    "status.ACTIVE": "Active",
    "status.PENDING": "Pending",
    "status.BLOCKED": "Blocked",
    "status.COMPLETED": "Completed",
    "status.IN_PROGRESS": "In Progress",
    "status.OVERDUE": "Overdue",
    "status.HEALTHY": "Healthy",
    "status.SPECIAL": "Special",
    "goal.LOSE_WEIGHT": "Lose Weight",
    "goal.GAIN_WEIGHT": "Gain Weight",
    "goal.GAIN_MUSCLE": "Gain Muscle",
    "goal.BODY_RECOMPOSITION": "Lose Weight & Gain Muscle (Body Recomposition)",
    "goal.MAINTAIN_WEIGHT": "Maintain Current Weight",
    "goal.IMPROVE_FITNESS": "Improve Overall Fitness",
    "activity.SEDENTARY": "Sedentary (desk job, minimal movement)",
    "activity.LIGHT": "Lightly Active (1-3 workouts/week)",
    "activity.MODERATE": "Moderately Active (3-5 workouts/week)",
    "activity.ACTIVE": "Very Active (6-7 workouts/week)",
    "activity.VERY_ACTIVE": "Athlete / Physical Labor (2x daily)",
    "dietary.BALANCED": "Balanced",
    "dietary.HIGH_PROTEIN": "High Protein",
    "dietary.LOW_CARB": "Low Carb",
    "dietary.VEGETARIAN": "Vegetarian",
    "dietary.HALAL_TRADITIONAL": "Halal Traditional",
    "guidance.goal.LOSE_WEIGHT":
      "Maintain a steady 450 kcal daily deficit with high-volume vegetables and lean protein.",
    "guidance.goal.GAIN_WEIGHT":
      "Add nutrient-dense calories (+400 kcal/day) across 4-5 structured meals.",
    "guidance.goal.GAIN_MUSCLE":
      "Prioritize progressive strength training and hit your daily protein target (+250 kcal surplus).",
    "guidance.goal.BODY_RECOMPOSITION":
      "Pair a slight 150 kcal deficit with high protein intake and resistance workouts.",
    "guidance.goal.MAINTAIN_WEIGHT":
      "Keep energy intake balanced near your TDEE while staying consistent with movement.",
    "guidance.goal.IMPROVE_FITNESS":
      "Fuel both cardio endurance and strength sessions with balanced macros and hydration.",
    "guidance.activity.SEDENTARY":
      "Aim for short 10-minute walking breaks after meals to improve glucose control.",
    "guidance.activity.LIGHT":
      "Keep 2-3 structured exercise sessions weekly alongside daily step goals.",
    "guidance.activity.MODERATE":
      "Balance workout days with adequate sleep and post-workout protein recovery.",
    "guidance.activity.ACTIVE":
      "Increase complex carbs around training windows and prioritize electrolyte hydration.",
    "guidance.activity.VERY_ACTIVE":
      "Monitor recovery closely and never skip post-training carbohydrate + protein replenishment.",
    "guidance.dietary.BALANCED":
      "Include whole grains, lean fish/poultry, lentils, and colorful seasonal vegetables.",
    "guidance.dietary.HIGH_PROTEIN":
      "Anchor every meal with eggs, fish, chicken breast, Greek yogurt, or dal.",
    "guidance.dietary.LOW_CARB":
      "Swap refined rice portions for extra leafy greens, healthy fats, and lean protein.",
    "guidance.dietary.VEGETARIAN":
      "Combine lentils (dal), chickpeas, paneer, tofu, nuts, and seeds for complete amino acids.",
    "guidance.dietary.HALAL_TRADITIONAL":
      "Choose Light Jhol over Rich Bhuna to enjoy traditional flavors with lower cooking oil.",
    "rec.title": "Personalized Nutrition & Fitness Plan",
    "rec.subtitle":
      "Dynamically calculated from your age, height, weight, goal, activity level, and dietary preference.",
    "rec.calories": "Daily Calories",
    "rec.protein": "Protein Target",
    "rec.carbs": "Carbs Target",
    "rec.fat": "Fat Target",
    "rec.water": "Daily Water Goal",
    "rec.mealPlan": "Suggested Meal Portions",
    "rec.alternatives": "Smart Food Alternatives",
    "rec.guidance": "Personalized Guidance",
    "body.goalWeight": "Goal Weight & Remaining",
    "body.remainingToLose": "to lose",
    "body.remainingToGain": "to gain",
    "body.atGoal": "At goal weight",
    "body.setTarget": "Set target weight in Profile",
    "common.retry": "Retry",
    "common.save": "Save Changes",
    "common.cancel": "Cancel",
  },
  [AppLanguage.BN]: {
    "app.tagline": "পার্সোনাল নিউট্রিশন স্টুডিও",
    "app.footer":
      "সঠিক পরিমাণ ও রান্নার ধরন অনুযায়ী দেশি ও ঘরোয়া খাবারের ক্যালরি ট্র্যাকিং।",
    "nav.dashboard": "পুষ্টি ড্যাশবোর্ড",
    "nav.body": "শরীর ও ওজন ট্র্যাকিং",
    "nav.workouts": "ব্যায়াম ও ক্যালরি বার্ন",
    "nav.profile": "প্রোফাইল ও লক্ষ্য",
    "nav.admin.monitor": "সিস্টেম মনিটর",
    "nav.admin.users": "ব্যবহারকারী",
    "nav.admin.foods": "খাবার তালিকা",
    "nav.admin.requests": "খাবারের অনুরোধ",
    "nav.admin.exercises": "ব্যায়াম তালিকা",
    "nav.admin.settings": "সেটিংস",
    "nav.admin.profile": "প্রোফাইল",
    "nav.logout": "সাইন আউট",
    "nav.language": "ভাষা",
    "lang.en": "English",
    "lang.bn": "বাংলা",
    "theme.light": "লাইট",
    "theme.dark": "ডার্ক",
    "theme.system": "সিস্টেম",
    "theme.active": "সক্রিয়",
    "status.ACTIVE": "সক্রিয়",
    "status.PENDING": "অপেক্ষমান",
    "status.BLOCKED": "ব্লকড",
    "status.COMPLETED": "সম্পন্ন",
    "status.IN_PROGRESS": "চলমান",
    "status.OVERDUE": "বিলম্বিত",
    "status.HEALTHY": "স্বাস্থ্যকর",
    "status.SPECIAL": "বিশেষ",
    "goal.LOSE_WEIGHT": "ওজন কমানো",
    "goal.GAIN_WEIGHT": "ওজন বাড়ানো",
    "goal.GAIN_MUSCLE": "পেশি গঠন",
    "goal.BODY_RECOMPOSITION": "ওজন কমানো ও পেশি গঠন (বডি রিকম্পোজিশন)",
    "goal.MAINTAIN_WEIGHT": "বর্তমান ওজন ধরে রাখা",
    "goal.IMPROVE_FITNESS": "সামগ্রিক ফিটনেস উন্নত করা",
    "activity.SEDENTARY": "কম সক্রিয় (ডেস্ক জব, অল্প চলাফেরা)",
    "activity.LIGHT": "হালকা সক্রিয় (সপ্তাহে ১-৩ দিন ব্যায়াম)",
    "activity.MODERATE": "মাঝারি সক্রিয় (সপ্তাহে ৩-৫ দিন ব্যায়াম)",
    "activity.ACTIVE": "অধিক সক্রিয় (সপ্তাহে ৬-৭ দিন ব্যায়াম)",
    "activity.VERY_ACTIVE": "অ্যাথলেট / কায়িক শ্রম (দিনে ২ বার)",
    "dietary.BALANCED": "সুষম খাবার",
    "dietary.HIGH_PROTEIN": "উচ্চ প্রোটিন",
    "dietary.LOW_CARB": "কম শর্করা (লো-কার্ব)",
    "dietary.VEGETARIAN": "নিরামিষ (ভেজিটেরিয়ান)",
    "dietary.HALAL_TRADITIONAL": "হালাল দেশি খাবার",
    "guidance.goal.LOSE_WEIGHT":
      "প্রতিদিন ৪৫০ কিলোক্যালরি ঘাটতি বজায় রাখুন এবং প্রচুর শাকসবজি ও চর্বিহীন প্রোটিন গ্রহণ করুন।",
    "guidance.goal.GAIN_WEIGHT":
      "পুষ্টিকর খাবারের মাধ্যমে দিনে অতিরিক্ত +৪০০ কিলোক্যালরি ৪-৫ বেলায় ভাগ করে খান।",
    "guidance.goal.GAIN_MUSCLE":
      "নিয়মিত স্ট্রেংথ ট্রেনিংয়ের পাশাপাশি প্রতিদিন প্রোটিনের লক্ষ্যমাত্রা পূরণ করুন (+২৫০ কিলোক্যালরি)।",
    "guidance.goal.BODY_RECOMPOSITION":
      "সামান্য ১৫০ কিলোক্যালরি ঘাটতির সাথে উচ্চ প্রোটিন ও ওয়েট ট্রেনিং চালিয়ে যান।",
    "guidance.goal.MAINTAIN_WEIGHT":
      "আপনার TDEE অনুযায়ী ক্যালরি গ্রহণ সমান রাখুন এবং নিয়মিত হাঁটা বা ব্যায়াম করুন।",
    "guidance.goal.IMPROVE_FITNESS":
      "কার্ডিও এবং স্ট্রেংথ ব্যায়ামের জন্য সুষম ম্যাক্রো এবং পর্যাপ্ত পানি পান নিশ্চিত করুন।",
    "guidance.activity.SEDENTARY":
      "খাবারের পর অন্তত ১০ মিনিট হাঁটার অভ্যাস গড়ে তুলুন।",
    "guidance.activity.LIGHT":
      "সপ্তাহে ২-৩ দিন নিয়মিত ব্যায়াম এবং দৈনিক হাঁটার লক্ষ্য বজায় রাখুন।",
    "guidance.activity.MODERATE":
      "ব্যায়ামের পাশাপাশি পর্যাপ্ত ঘুম ও ব্যায়াম-পরবর্তী প্রোটিন গ্রহণ নিশ্চিত করুন।",
    "guidance.activity.ACTIVE":
      "ব্যায়ামের আগে ও পরে জটিল শর্করা এবং পর্যাপ্ত ইলেক্ট্রোলাইটযুক্ত পানি পান করুন।",
    "guidance.activity.VERY_ACTIVE":
      "শরীরের রিকভারি পর্যবেক্ষণ করুন এবং ব্যায়ামের পর শর্করা ও প্রোটিন গ্রহণ মিস করবেন না।",
    "guidance.dietary.BALANCED":
      "লাল চাল/রুটি, মাছ, মুরগি, ডাল এবং মৌসুমি সবজি প্রতিদিনের তালিকায় রাখুন।",
    "guidance.dietary.HIGH_PROTEIN":
      "প্রতিটি প্রধান খাবারে ডিম, মাছ, মুরগির বুকের মাংস, দই বা ডাল রাখুন।",
    "guidance.dietary.LOW_CARB":
      "ভাতের পরিমাণ কমিয়ে শাকসবজি, স্বাস্থ্যকর চর্বি ও প্রোটিনের পরিমাণ বাড়ান।",
    "guidance.dietary.VEGETARIAN":
      "পূর্ণাঙ্গ অ্যামিনো অ্যাসিডের জন্য ডাল, ছোলা, পনির, বাদাম ও বীজ একসাথে খান।",
    "guidance.dietary.HALAL_TRADITIONAL":
      "অতিরিক্ত তেল এড়াতে রিচ ভুনার বদলে হালকা ঝোল বেছে নিন।",
    "rec.title": "ব্যক্তিগত পুষ্টি ও ফিটনেস পরিকল্পনা",
    "rec.subtitle":
      "আপনার বয়স, উচ্চতা, ওজন, লক্ষ্য, সক্রিয়তা ও খাদ্যাভ্যাস অনুযায়ী স্বয়ংক্রিয়ভাবে নির্ধারিত।",
    "rec.calories": "দৈনিক ক্যালরি",
    "rec.protein": "প্রোটিন লক্ষ্য",
    "rec.carbs": "শর্করা লক্ষ্য",
    "rec.fat": "চর্বি লক্ষ্য",
    "rec.water": "দৈনিক পানি পান",
    "rec.mealPlan": "প্রস্তাবিত খাবারের পরিমাণ",
    "rec.alternatives": "স্মার্ট বিকল্প খাবার",
    "rec.guidance": "ব্যক্তিগত পরামর্শ",
    "body.goalWeight": "লক্ষ্য ওজন ও অবশিষ্ট",
    "body.remainingToLose": "কমাতে বাকি",
    "body.remainingToGain": "বাড়াতে বাকি",
    "body.atGoal": "লক্ষ্য অর্জিত",
    "body.setTarget": "প্রোফাইলে লক্ষ্য ওজন সেট করুন",
    "common.retry": "আবার চেষ্টা করুন",
    "common.save": "সংরক্ষণ করুন",
    "common.cancel": "বাতিল",
  },
};
