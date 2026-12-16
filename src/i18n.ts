/**
 * English text is the key; Bangla is looked up by it and falls back to English when missing.
 * Use {name} placeholders for values. User data (exercise and workout names) is never translated.
 */
export type Lang = 'en' | 'bn'
export type Vars = Record<string, string | number>

export const BN: Record<string, string> = {
  // navigation and shell
  Today: 'আজ', Plan: 'প্ল্যান', Exercises: 'ব্যায়াম', Progress: 'অগ্রগতি', Settings: 'সেটিংস', Main: 'প্রধান মেনু',
  'Syncing…': 'সিঙ্ক হচ্ছে…', Synced: 'সিঙ্ক হয়েছে', Offline: 'অফলাইন', 'Sync error': 'সিঙ্কে সমস্যা',
  'This device only': 'শুধু এই ডিভাইসে', 'Loading…': 'লোড হচ্ছে…',

  // days
  Yesterday: 'গতকাল', Sunday: 'রবিবার', Monday: 'সোমবার', Tuesday: 'মঙ্গলবার', Wednesday: 'বুধবার',
  Thursday: 'বৃহস্পতিবার', Friday: 'শুক্রবার', Saturday: 'শনিবার',

  // today
  'Previous day': 'আগের দিন', 'Next day': 'পরের দিন',
  'Get plans that fit you.': 'আপনার জন্য মানানসই প্ল্যান পান।',
  'Add your age, weight or any injuries so an AI can suggest the right exercises. All optional.':
    'বয়স, ওজন বা কোনো চোট থাকলে যোগ করুন, যাতে AI সঠিক ব্যায়াম বলে দিতে পারে। সবই ঐচ্ছিক।',
  'Add details': 'তথ্য যোগ করুন', 'Not now': 'এখন না', 'Day progress': 'দিনের অগ্রগতি',
  '{name} day': '{name} দিন', 'Rest day': 'বিশ্রামের দিন', '{done}/{total} sets': '{done}/{total} সেট',
  'Workout progress': 'ওয়ার্কআউটের অগ্রগতি', points: 'পয়েন্ট', 'day streak': 'দিনের স্ট্রিক', total: 'মোট',
  'Resume workout': 'ওয়ার্কআউট আবার শুরু করুন', 'Start workout': 'ওয়ার্কআউট শুরু করুন',
  'Workout for this day': 'এই দিনের ওয়ার্কআউট', 'Planned: {name}': 'পরিকল্পিত: {name}',
  'Recovery counts too, and it never breaks your streak. Feeling strong? Pick a workout above.':
    'বিশ্রামও ট্রেনিংয়ের অংশ, এতে স্ট্রিক ভাঙে না। শক্তি পাচ্ছেন? ওপর থেকে একটা ওয়ার্কআউট বেছে নিন।',
  '{name}: mark all sets done': '{name}: সব সেট শেষ হিসেবে চিহ্নিত করুন',
  '{name}: mark all sets not done': '{name}: সব সেট বাকি হিসেবে চিহ্নিত করুন',
  Exercise: 'ব্যায়াম', 'Removed exercise': 'মুছে ফেলা ব্যায়াম', 'each side': 'প্রতি পাশে',
  '{n} set': '{n} সেট', '{n} sets': '{n} সেট', '{done}/{total} done': '{done}/{total} শেষ',
  'Set {n}, {target}': 'সেট {n}, {target}', 'Set {n}, {target} reps': 'সেট {n}, {target} রেপ',
  'How to': 'কীভাবে করবেন', 'How to do {name} (opens YouTube)': '{name} কীভাবে করবেন (YouTube খুলবে)',

  // plan
  'Set your week once. Each day builds itself.': 'একবার সপ্তাহ সাজিয়ে নিন। প্রতিদিনের তালিকা নিজে থেকেই তৈরি হবে।',
  'Weekly split': 'সাপ্তাহিক রুটিন', '{day} workout': '{day}-এর ওয়ার্কআউট', Rest: 'বিশ্রাম', Workouts: 'ওয়ার্কআউট',
  '{n} exercises': '{n}টি ব্যায়াম', Done: 'হয়েছে', Edit: 'এডিট', Name: 'নাম',
  'Add exercises in the Exercises tab first.': 'আগে "ব্যায়াম" ট্যাবে ব্যায়াম যোগ করুন।',
  'Delete "{name}"? Days using it become rest days.': '"{name}" মুছবেন? যেসব দিনে এটা আছে সেগুলো বিশ্রামের দিন হয়ে যাবে।',
  'Delete workout': 'ওয়ার্কআউট মুছুন', 'New workout name, e.g. Full body': 'নতুন ওয়ার্কআউটের নাম, যেমন Full body',
  'New workout name': 'নতুন ওয়ার্কআউটের নাম', Add: 'যোগ করুন',

  // progress
  'Points go up when you train and down when you skip a planned day.': 'ট্রেনিং করলে পয়েন্ট বাড়ে, পরিকল্পিত দিন বাদ দিলে কমে।',
  'total points': 'মোট পয়েন্ট', 'current streak': 'বর্তমান স্ট্রিক', 'best streak': 'সেরা স্ট্রিক',
  'last 7 days, avg': 'গত ৭ দিনের গড়', 'Last 14 days': 'গত ১৪ দিন',
  'Daily completion for the last 14 days': 'গত ১৪ দিনের প্রতিদিনের অগ্রগতি', rest: 'বিশ্রাম',
  'Green: 50% or more of sets, so your streak lives. Red: below 50% on a past day. Grey: rest or today so far.':
    'সবুজ: ৫০% বা তার বেশি সেট, তাই স্ট্রিক টিকে আছে। লাল: আগের কোনো দিনে ৫০%-এর কম। ধূসর: বিশ্রাম, বা আজ এখন পর্যন্ত।',
  'How scoring works': 'স্কোর যেভাবে হিসাব হয়',
  '10 points per set, +50 for finishing the whole day. Your streak adds up to +100% on top. A planned day under 50% resets the streak and costs 20 points, and your total never drops below zero. Rest days never break a streak.':
    'প্রতি সেটে ১০ পয়েন্ট, পুরো দিন শেষ করলে আরও ৫০। স্ট্রিক থাকলে এর ওপর সর্বোচ্চ +১০০% বাড়তি পাবেন। কোনো পরিকল্পিত দিনে ৫০%-এর কম করলে স্ট্রিক শূন্য হয়ে যায় আর ২০ পয়েন্ট কাটা যায়, তবে মোট পয়েন্ট কখনো শূন্যের নিচে নামে না। বিশ্রামের দিনে স্ট্রিক ভাঙে না।',

  // login
  'Your workouts plan themselves. Sign in to keep them in sync across your devices.':
    'আপনার ওয়ার্কআউট নিজে থেকেই সাজানো হয়। সব ডিভাইসে একই তথ্য রাখতে সাইন ইন করুন।',
  'Continue with Google': 'Google দিয়ে চালিয়ে যান', 'or use email': 'অথবা ইমেইল দিয়ে', Email: 'ইমেইল',
  Password: 'পাসওয়ার্ড', 'Sign in': 'সাইন ইন', 'Create account': 'অ্যাকাউন্ট খুলুন',
  'New here? Create an account': 'নতুন? একটা অ্যাকাউন্ট খুলুন', 'Have an account? Sign in': 'অ্যাকাউন্ট আছে? সাইন ইন করুন',
  'Use on this device only': 'শুধু এই ডিভাইসে ব্যবহার করুন',

  // exercises
  'Your library. Add to workouts in Plan.': 'আপনার ব্যায়ামের তালিকা। "প্ল্যান"-এ গিয়ে ওয়ার্কআউটে যোগ করুন।',
  'Import with AI': 'AI দিয়ে ইমপোর্ট', New: 'নতুন',
  'Upper body': 'শরীরের উপরের অংশ', 'Lower body': 'শরীরের নিচের অংশ', Core: 'কোর', Other: 'অন্যান্য',
  Reps: 'রেপ', Timed: 'সময় ধরে', Weighted: 'ওজনসহ', 'rest {n}s': 'বিশ্রাম {n} সেকেন্ড',
  'Edit {name}': '{name} এডিট করুন', 'No exercises yet. Add your first one.': 'এখনো কোনো ব্যায়াম নেই। প্রথমটা যোগ করুন।',
  'Delete "{name}"? It is removed from all workouts.': '"{name}" মুছবেন? সব ওয়ার্কআউট থেকে এটা সরে যাবে।',
  'New exercise': 'নতুন ব্যায়াম', 'Edit exercise': 'ব্যায়াম এডিট', Type: 'ধরন', 'Exercise type': 'ব্যায়ামের ধরন',
  'Muscle group': 'পেশির অংশ', 'Sets (seconds per set)': 'সেট (প্রতি সেটে কত সেকেন্ড)', 'Sets (reps per set)': 'সেট (প্রতি সেটে কত রেপ)',
  'Set {n}': 'সেট {n}', 'Set {n} target': 'সেট {n}-এর লক্ষ্য', 'Remove set {n}': 'সেট {n} সরান', 'Add set': 'সেট যোগ করুন',
  'Done on each side (left, then right)': 'দুই পাশে আলাদা করে (আগে বাঁ, পরে ডান)',
  'Rest between sets (seconds)': 'সেটের মাঝে বিশ্রাম (সেকেন্ড)', 'Weight ({unit}, optional)': 'ওজন ({unit}, ঐচ্ছিক)',
  Delete: 'মুছুন', Save: 'সেভ করুন', Close: 'বন্ধ',

  // session
  'Leave workout': 'ওয়ার্কআউট ছেড়ে যান', Finished: 'শেষ', 'Step {n} of {total}': 'ধাপ {n} / {total}',
  'Session progress': 'সেশনের অগ্রগতি', 'Mute sounds': 'শব্দ বন্ধ করুন', 'Unmute sounds': 'শব্দ চালু করুন',
  'Set {n} of {total}': 'সেট {n} / {total}', 'left side': 'বাঁ পাশ', 'right side': 'ডান পাশ', reps: 'রেপ',
  '{n} reps': '{n} রেপ', 'set {n}': 'সেট {n}', 'with {weight}': '{weight} সহ', 'Start timer': 'টাইমার শুরু',
  'Skip this set': 'এই সেট বাদ দিন', 'Skip this side': 'এই পাশ বাদ দিন', 'Next: {step}': 'পরের ধাপ: {step}',
  'Get ready': 'প্রস্তুত হন', Resume: 'আবার শুরু', Pause: 'থামান', 'Finish early': 'আগেই শেষ করুন',
  'Switch sides': 'পাশ বদলান', 'Skip rest': 'বিশ্রাম বাদ দিন', 'Up next: {step}': 'এরপর: {step}',
  'Workout complete': 'ওয়ার্কআউট শেষ!', 'Session ended': 'সেশন শেষ হয়েছে',
  '{done} of {total} sets done today': 'আজ {total}টি সেটের মধ্যে {done}টি শেষ', 'points today': 'আজকের পয়েন্ট',
  'Back to today': 'আজকের পাতায় ফিরুন',

  // import
  'Plan imported': 'প্ল্যান ইমপোর্ট হয়েছে', exercise: 'ব্যায়াম', exercises: 'ব্যায়াম', workout: 'ওয়ার্কআউট', workouts: 'ওয়ার্কআউট',
  'Added {ex} new {exWord} and {wo} {woWord}.': 'নতুন {ex}টি {exWord} আর {wo}টি {woWord} যোগ হয়েছে।',
  'Added {ex} new {exWord} and {wo} {woWord}, reused {r} you already had.':
    'নতুন {ex}টি {exWord} আর {wo}টি {woWord} যোগ হয়েছে, আগে থেকে থাকা {r}টি আবার ব্যবহার হয়েছে।',
  'Your weekly schedule was replaced.': 'আপনার সাপ্তাহিক রুটিন বদলে দেওয়া হয়েছে।',
  'Your weekly schedule is unchanged.': 'আপনার সাপ্তাহিক রুটিন আগের মতোই আছে।',
  'Open plan': 'প্ল্যান খুলুন', 'Import another': 'আরেকটা ইমপোর্ট করুন',
  'Let a chatbot design your plan, then paste the result here.': 'একটা চ্যাটবটকে দিয়ে প্ল্যান বানিয়ে নিন, তারপর ফলাফল এখানে পেস্ট করুন।',
  '1. Copy the prompt': '১. প্রম্পট কপি করুন',
  'Paste it into ChatGPT, Claude, Gemini or any chatbot. It will ask you a few questions, then reply with a block of JSON.':
    'এটা ChatGPT, Claude, Gemini বা যেকোনো চ্যাটবটে পেস্ট করুন। সেটা আপনাকে কয়েকটা প্রশ্ন করবে, তারপর JSON আকারে উত্তর দেবে। প্রম্পটটা ইংরেজিতে রাখা হয়েছে, যাতে চ্যাটবট ঠিক ফরম্যাটে উত্তর দেয়।',
  'Include my details in the prompt': 'প্রম্পটে আমার তথ্য যোগ করুন',
  'This will be sent to the chatbot you paste into: ': 'এগুলো সেই চ্যাটবটের কাছে যাবে যেখানে আপনি পেস্ট করবেন: ',
  'Not included. Your details: ': 'যোগ করা হয়নি। আপনার তথ্য: ',
  'Tip: add your age, weight and injuries in Settings and they can be included here, so the plan fits you.':
    'টিপস: সেটিংসে বয়স, ওজন আর চোটের কথা যোগ করলে সেগুলো এখানে যোগ করা যাবে, তাতে প্ল্যান আপনার জন্য মানানসই হবে।',
  'Open Settings': 'সেটিংস খুলুন', Copied: 'কপি হয়েছে', 'Copy prompt': 'প্রম্পট কপি করুন',
  'Show the prompt': 'প্রম্পট দেখুন', 'Prompt text': 'প্রম্পটের লেখা', '2. Paste the reply': '২. উত্তর পেস্ট করুন',
  "Paste the chatbot's whole reply here. Extra text around the JSON is fine.":
    'চ্যাটবটের পুরো উত্তর এখানে পেস্ট করুন। JSON-এর আশেপাশে বাড়তি লেখা থাকলেও সমস্যা নেই।',
  'Chatbot reply': 'চ্যাটবটের উত্তর', "Can't import this yet": 'এটা এখনো ইমপোর্ট করা যাচ্ছে না',
  '3. Check and add': '৩. দেখে নিয়ে যোগ করুন',
  '{ex} new {exWord}, {wo} {woWord}.': 'নতুন {ex}টি {exWord}, {wo}টি {woWord}।',
  '{ex} new {exWord}, {r} already in your library (kept as they are), {wo} {woWord}.':
    'নতুন {ex}টি {exWord}, {r}টি আগে থেকেই আপনার তালিকায় আছে (যেমন আছে তেমনই থাকবে), {wo}টি {woWord}।',
  'Heads up': 'খেয়াল করুন', 'already have': 'আগে থেকেই আছে', new: 'নতুন', 'Weekly schedule': 'সাপ্তাহিক রুটিন',
  Day: 'দিন', Now: 'এখন', Imported: 'ইমপোর্ট করা',
  'Also replace my weekly schedule with the imported one': 'আমার সাপ্তাহিক রুটিনও ইমপোর্ট করাটা দিয়ে বদলে দিন',
  'Add to my library': 'আমার তালিকায় যোগ করুন',
  'Nothing you already have is changed or deleted.': 'আপনার আগের কিছুই বদলাবে না বা মুছবে না।',

  // reminders
  Reminders: 'রিমাইন্ডার', 'Turn off here': 'এই ডিভাইসে বন্ধ করুন', 'Turn on here': 'এই ডিভাইসে চালু করুন',
  'Reminders are on, but this browser is blocking notifications. Allow them in the site settings.':
    'রিমাইন্ডার চালু আছে, কিন্তু এই ব্রাউজার নোটিফিকেশন আটকে রাখছে। সাইটের সেটিংস থেকে অনুমতি দিন।',
  'Next reminder: {day} at {time} for {workout}.': 'পরের রিমাইন্ডার: {day}, {time}-এ, {workout}।',
  'No upcoming reminders. Add a time on a training day below.': 'সামনে কোনো রিমাইন্ডার নেই। নিচে কোনো ট্রেনিংয়ের দিনে সময় যোগ করুন।',
  'Same time on all training days': 'সব ট্রেনিংয়ের দিনে একই সময়', 'Add to training days': 'ট্রেনিংয়ের দিনগুলোতে যোগ করুন',
  'Send test notification': 'টেস্ট নোটিফিকেশন পাঠান', 'Setly test': 'Setly টেস্ট',
  'Reminders are working on this device.': 'রিমাইন্ডার এই ডিভাইসে ঠিকমতো কাজ করছে।',
  'Reminders skip rest days and days you have already finished.': 'বিশ্রামের দিন আর যেদিনের ওয়ার্কআউট শেষ, সেদিন রিমাইন্ডার আসবে না।',
  'They are scheduled on your phone for the next two weeks, so they arrive even when Setly is closed. Open the app now and then to keep them topped up.':
    'পরের দুই সপ্তাহের রিমাইন্ডার ফোনে সেট করা থাকে, তাই Setly বন্ধ থাকলেও আসবে। মাঝে মাঝে অ্যাপটা খুললে সেগুলো আবার নতুন করে সেট হয়ে যাবে।',
  'On the web they appear while Setly is open in a tab or installed app, and shortly after you reopen it if one was missed. The Android app reminds you even when it is closed.':
    'ওয়েবে Setly কোনো ট্যাবে বা ইনস্টল করা অ্যাপে খোলা থাকলে রিমাইন্ডার আসে, আর কোনোটা মিস হলে আবার খোলার পরপরই আসে। Android অ্যাপ বন্ধ থাকলেও মনে করিয়ে দেয়।',
  'Turning reminders on is per device; the times sync with your account.':
    'রিমাইন্ডার চালু করতে হয় প্রতিটা ডিভাইসে আলাদাভাবে; সময়গুলো আপনার অ্যাকাউন্টের সাথে সিঙ্ক হয়।',
  'Remove {time} reminder on {day}': '{day}-এর {time}-এর রিমাইন্ডার সরান',
  'New reminder time for {day}': '{day}-এর জন্য নতুন রিমাইন্ডারের সময়', 'Add reminder on {day}': '{day}-এ রিমাইন্ডার যোগ করুন',
  'Notifications are blocked. Turn them on for Setly in Android Settings, then try again.':
    'নোটিফিকেশন বন্ধ করা আছে। Android-এর সেটিংস থেকে Setly-র নোটিফিকেশন চালু করে আবার চেষ্টা করুন।',
  'For on-time reminders, allow "Alarms & reminders" for Setly in Android Settings. Until then they may arrive a few minutes late.':
    'সময়মতো রিমাইন্ডার পেতে Android-এর সেটিংসে Setly-কে "Alarms & reminders"-এর অনুমতি দিন। ততদিন রিমাইন্ডার কয়েক মিনিট দেরিতে আসতে পারে।',
  'This browser cannot show notifications. On iPhone, add Setly to your Home Screen first.':
    'এই ব্রাউজার নোটিফিকেশন দেখাতে পারে না। iPhone-এ আগে Setly-কে হোম স্ক্রিনে যোগ করুন।',
  'Notifications are blocked. Allow them for this site in your browser settings, then try again.':
    'নোটিফিকেশন বন্ধ করা আছে। ব্রাউজারের সেটিংস থেকে এই সাইটের জন্য অনুমতি দিয়ে আবার চেষ্টা করুন।',
  'Time for your {workout} workout': '{workout} ওয়ার্কআউটের সময় হয়েছে', Workout: 'ওয়ার্কআউট',
  set: 'সেট', sets: 'সেট', 'Tap to start.': 'শুরু করতে ট্যাপ করুন।',
  '{ex} {exWord}, {left} {setWord} to go. Tap to start.': '{ex}টি {exWord}, আরও {left} {setWord} বাকি। শুরু করতে ট্যাপ করুন।',

  // settings
  'Not syncing': 'সিঙ্ক হচ্ছে না', 'Up to date': 'সব আপডেটেড', 'Offline, will sync later': 'অফলাইন, পরে সিঙ্ক হবে',
  'Sync failed, will retry': 'সিঙ্ক হয়নি, আবার চেষ্টা করবে', Account: 'অ্যাকাউন্ট', 'Signed in as': 'সাইন ইন করা আছে:',
  'Sync now': 'এখনই সিঙ্ক করুন', 'Sign out': 'সাইন আউট',
  'You are using Setly on this device only. Sign in to back up and use it on your phone.':
    'আপনি শুধু এই ডিভাইসে Setly ব্যবহার করছেন। ব্যাকআপ রাখতে আর ফোনেও ব্যবহার করতে সাইন ইন করুন।',
  'Sign in or create account': 'সাইন ইন করুন বা অ্যাকাউন্ট খুলুন',
  'Cloud sync is not set up, so your data is stored on this device only. See the README to connect Supabase.':
    'ক্লাউড সিঙ্ক চালু করা হয়নি, তাই আপনার তথ্য শুধু এই ডিভাইসে আছে। Supabase যুক্ত করতে README দেখুন।',
  'Appearance, language and units': 'চেহারা, ভাষা ও একক', Theme: 'থিম', Dark: 'ডার্ক', Light: 'লাইট', Language: 'ভাষা',
  'Weight unit': 'ওজনের একক', Data: 'ডেটা', 'Export backup': 'ব্যাকআপ ডাউনলোড', 'Reset to starter plan': 'শুরুর প্ল্যানে ফিরে যান',
  'Reset exercises, workouts and your weekly plan to the starter set? Your history is cleared too.':
    'ব্যায়াম, ওয়ার্কআউট আর সাপ্তাহিক প্ল্যান শুরুর অবস্থায় ফিরিয়ে নেবেন? আপনার আগের সব রেকর্ডও মুছে যাবে।',

  // profile
  'About you': 'আপনার সম্পর্কে', optional: 'ঐচ্ছিক',
  'Nothing here is required or shown to anyone. It is only added to the AI prompt if you tick "Include my details" when you copy it, so the chatbot can suggest suitable exercises. It syncs with your account.':
    'এখানের কিছুই বাধ্যতামূলক নয়, আর কাউকে দেখানো হয় না। প্রম্পট কপি করার সময় "প্রম্পটে আমার তথ্য যোগ করুন" টিক দিলে তবেই এগুলো AI প্রম্পটে যায়, যাতে চ্যাটবট মানানসই ব্যায়াম বলতে পারে। এটা আপনার অ্যাকাউন্টের সাথে সিঙ্ক হয়।',
  Age: 'বয়স', Gender: 'লিঙ্গ', 'Prefer not to say': 'বলতে চাই না', Female: 'নারী', Male: 'পুরুষ', 'Non-binary': 'নন-বাইনারি',
  'Height (cm)': 'উচ্চতা (সেমি)', 'Weight ({unit})': 'ওজন ({unit})',
  'Injuries, limits or equipment (up to {n} characters)': 'চোট, সীমাবদ্ধতা বা সরঞ্জাম (সর্বোচ্চ {n} অক্ষর)',
  'For example: sore left knee, no pull-up bar, 20 minutes max': 'যেমন: বাঁ হাঁটুতে ব্যথা, পুল-আপ বার নেই, সর্বোচ্চ ২০ মিনিট',
  'Clear my details': 'আমার তথ্য মুছুন',
}

export function translate(lang: Lang | undefined, s: string, vars?: Vars): string {
  const out = (lang === 'bn' && BN[s]) || s
  return vars ? out.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : out
}

/** Bangla month names but Latin digits, to match the numbers everywhere else in the app. */
export const dateLocale = (lang: Lang | undefined) => (lang === 'bn' ? 'bn-BD-u-nu-latn' : undefined)
