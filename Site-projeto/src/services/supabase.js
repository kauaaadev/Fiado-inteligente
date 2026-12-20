import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://oiajrxaececmgwvzteoc.supabase.co'
const supabaseKey = 'sb_publishable_vTiQmWL-E7takiRGe59zpA_3mCKwm3j'

export const supabase = createClient(supabaseUrl, supabaseKey)