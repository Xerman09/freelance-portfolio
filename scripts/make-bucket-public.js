require("dotenv").config();
const { createClient } = require("@supabase/supabase-js");

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function main() {
  const bucketName = "portfolio-assets";
  console.log(`Setting bucket ${bucketName} to public...`);
  
  const { data, error } = await supabase.storage.updateBucket(bucketName, {
    public: true,
    fileSizeLimit: 5242880, // 5MB
    allowedMimeTypes: ["image/png", "image/jpeg", "image/webp", "image/jpg"]
  });

  if (error) {
    console.error("Error updating bucket:", error);
  } else {
    console.log("Bucket updated successfully:", data);
  }
}

main().catch(console.error);
