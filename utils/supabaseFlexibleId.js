const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const isUuidLike = (value) => typeof value === 'string' && UUID_REGEX.test(value);

/**
 * Load a row by Supabase UUID primary key or legacy firebase_id string.
 */
export const fetchRowByPrimaryOrFirebase = async (supabase, table, id, select = '*') => {
  if (!supabase || id === undefined || id === null || id === '') return null;

  if (isUuidLike(id)) {
    const byPk = await supabase.from(table).select(select).eq('id', id).maybeSingle();
    if (byPk.error) throw byPk.error;
    if (byPk.data) return byPk.data;
    const byFb = await supabase.from(table).select(select).eq('firebase_id', id).maybeSingle();
    if (byFb.error) throw byFb.error;
    return byFb.data;
  }

  const byFb = await supabase.from(table).select(select).eq('firebase_id', id).maybeSingle();
  if (byFb.error) throw byFb.error;
  if (byFb.data) return byFb.data;
  const byPk = await supabase.from(table).select(select).eq('id', id).maybeSingle();
  if (byPk.error) throw byPk.error;
  return byPk.data;
};
