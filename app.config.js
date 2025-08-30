import 'dotenv/config';

export default {
  expo: {
    name: "Ecolink-Mobile",
    slug: "ecolink",
    version: "1.0.0",
    extra: {
      supabaseUrl: process.env.SUPABASE_URL,
      supabaseAnonKey: process.env.SUPABASE_ANON_KEY,
    },
    plugins: [
      [
        "expo-location",
        {
          locationAlwaysAndWhenInUsePermission:
            "Allow Ecolink to access your location for reporting waste accurately.",
          locationWhenInUsePermission:
            "Allow Ecolink to access your location while using the app.",
        },
      ],
    ],
  },
};
