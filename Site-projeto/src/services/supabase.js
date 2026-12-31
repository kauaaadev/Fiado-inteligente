import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabaseConfigurado = Boolean(supabaseUrl && supabaseKey)

export const supabase = supabaseConfigurado
  ? createClient(supabaseUrl, supabaseKey, {
      auth: {
        // O fluxo implícito deixa o link de recuperação funcionar em outro navegador ou aparelho.
        flowType: 'implicit',
        detectSessionInUrl: true,
        persistSession: true,
      },
    })
  : null
