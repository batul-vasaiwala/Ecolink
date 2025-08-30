import { supabase } from "./supabaseClient";

/**
 * Add points to a user's e-wallet and log an activity
 * @param {string} userId 
 * @param {number} ptsToAdd 
 * @param {string} activity 
 */
export async function addPoints(userId, ptsToAdd, activity) {
  console.log("==== addPoints called ====");
  console.log("UserID:", userId, "Points to add:", ptsToAdd);

  
  if (!activity) {
   
    if (ptsToAdd === 10) {
      activity = "Reporting Waste";       // default 10 points for waste report
    } else if (ptsToAdd === 15) {
      activity = "Pickup Request";        // default 5 points for pickup request
    } else {
      activity = "General Activity";      // fallback
    }
  }

  const { data, error } = await supabase
    .from("ewallet")
    .select("*")
    .eq("user_id", userId)
    .limit(1);

  const wallet = data?.[0];
  console.log("Select result (array):", data, "Error:", error);

  const message = `${ptsToAdd} points earned for ${activity}`;

  if (wallet) {
    let history = [];
    try {
      history = wallet.history ? JSON.parse(wallet.history) : [];
    } catch (e) {
      console.error("Error parsing history JSON:", e);
    }

    const newEntry = {
      activity: message,
      rawActivity: activity,
      points: `+${ptsToAdd}`,
      date: new Date().toISOString(),
    };
    const updatedHistory = [newEntry, ...history];

    const updatedFields = {
      points: wallet.points + ptsToAdd,
      total_earned: wallet.total_earned + ptsToAdd,
      wallet_balance: wallet.wallet_balance + ptsToAdd,
      last_updated: new Date().toISOString(),
      history: JSON.stringify(updatedHistory),
    };

    const { error: updateError } = await supabase
      .from("ewallet")
      .update(updatedFields)
      .eq("user_id", userId);

    if (updateError) {
      console.error("UPDATE error:", updateError);
    } else {
      console.log("Wallet updated successfully.");
    }
    return;
  }

  // Insert new wallet row if not exists
  console.log("No wallet row exists, inserting...");
  const newHistory = [
    {
      activity: message,
      rawActivity: activity,
      points: `+${ptsToAdd}`,
      date: new Date().toISOString(),
    },
  ];

  const { error: insertError } = await supabase.from("ewallet").insert({
    user_id: userId,
    points: ptsToAdd,
    total_earned: ptsToAdd,
    wallet_balance: ptsToAdd,
    last_updated: new Date().toISOString(),
    history: JSON.stringify(newHistory),
  });

  if (insertError) {
    console.log("INSERT error:", insertError);
  } else {
    console.log("Wallet created and points added.");
  }
}
