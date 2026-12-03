import { getSupabaseAdmin } from '../config/supabase.js'
import { seedDatabase } from './seedData.js'

async function main() {
  const supabase = getSupabaseAdmin()
  console.log('Seeding Navjeevan Smart Supabase database...')
  const result = await seedDatabase(supabase, { preserveExistingAdmins: true })
  console.log('Seed complete:', result.counts)
}

main().catch(err => {
  console.error('Seed failed:', err)
  process.exit(1)
})
