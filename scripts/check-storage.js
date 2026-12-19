require("dotenv").config();
const { createClient } = require("@supabase/supabase-js");

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function main() {
  const { data: buckets, error: bucketError } = await supabase.storage.listBuckets();
  if (bucketError) {
    console.error("Error listing buckets:", bucketError);
    return;
  }
  
  console.log("Buckets:", buckets.map(b => `${b.name} (Public: ${b.public})`));
  
  const bucketName = "portfolio-assets";
  const { data: files, error: fileError } = await supabase.storage.from(bucketName).list();
  if (fileError) {
    console.error(`Error listing files in ${bucketName}:`, fileError);
    return;
  }
  
  console.log(`Files in ${bucketName}:`, files.map(f => f.name));
}

main().catch(console.error);
