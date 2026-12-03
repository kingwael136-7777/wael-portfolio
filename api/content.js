import { createClient } from '@supabase/supabase-js';
export default async function handler(req, res) {
  res.setHeader('Cache-Control','no-store');
  if (req.method !== 'GET') return res.status(405).json({error:'Method not allowed'});
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return res.status(503).json({error:'Not configured'});
  try {
    const db = createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
    const [p,c] = await Promise.all([
      db.from('projects').select('*').order('sort_order').order('id'),
      db.from('certifications').select('*').order('sort_order').order('id')
    ]);
    if (p.error || c.error) throw new Error('Database query failed');
    return res.status(200).json({projects:p.data,certifications:c.data});
  } catch { return res.status(503).json({error:'Content unavailable'}); }
}
