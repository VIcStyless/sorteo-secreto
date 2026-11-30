import { createClient } from '@supabase/supabase-js'

export function createSupabaseApi(url, anonKey) {
  const client = createClient(url, anonKey, { auth: { persistSession: false } })

  async function rpc(fn, params) {
    const { data, error } = await client.rpc(fn, params)
    if (error) throw new Error(error.message)
    if (data && data.error) throw new Error(data.error)
    return data
  }

  const who = (code, pid, pin) => ({ p_code: code, p_pid: pid, p_pin: pin })
  const adm = (code, token) => ({ p_code: code, p_token: token })

  return {
    mode: 'supabase',
    createGroup: (g) =>
      rpc('create_group', {
        p_name: g.name,
        p_budget: g.budget ?? null,
        p_event_date: g.eventDate || null,
        p_location: g.location || null,
        p_prev_code: g.prevCode || null,
        p_prev_token: g.prevToken || null,
        p_mode: g.mode || 'draw',
      }),
    groupInfo: (code) => rpc('group_info', { p_code: code }),
    joinGroup: (code, name, pin, receiver) =>
      rpc('join_group', { p_code: code, p_name: name, p_pin: pin, p_receiver: receiver || null }),
    setMyReceiver: (code, pid, pin, receiver) =>
      rpc('set_my_receiver', { ...who(code, pid, pin), p_receiver: receiver || null }),
    participantView: (code, pid, pin) => rpc('participant_view', who(code, pid, pin)),
    markViewed: (code, pid, pin) => rpc('mark_viewed', who(code, pid, pin)),
    updateWishlist: (code, pid, pin, items) =>
      rpc('update_wishlist', { ...who(code, pid, pin), p_items: items }),
    setBought: (code, pid, pin, bought) =>
      rpc('set_bought', { ...who(code, pid, pin), p_bought: bought }),
    getMessages: (code, pid, pin) => rpc('get_messages', who(code, pid, pin)),
    sendMessage: (code, pid, pin, thread, body) =>
      rpc('send_message', { ...who(code, pid, pin), p_thread: thread, p_body: body }),
    approveRedraw: (code, pid, pin) => rpc('approve_redraw', who(code, pid, pin)),

    adminView: (code, token) => rpc('admin_view', adm(code, token)),
    adminUpdateGroup: (code, token, g) =>
      rpc('admin_update_group', {
        ...adm(code, token),
        p_name: g.name,
        p_budget: g.budget ?? null,
        p_event_date: g.eventDate || null,
        p_location: g.location || null,
      }),
    adminAddExclusion: (code, token, giver, receiver, both) =>
      rpc('admin_add_exclusion', { ...adm(code, token), p_giver: giver, p_receiver: receiver, p_both: both }),
    adminRemoveExclusion: (code, token, giver, receiver) =>
      rpc('admin_remove_exclusion', { ...adm(code, token), p_giver: giver, p_receiver: receiver }),
    adminRemoveParticipant: (code, token, pid) =>
      rpc('admin_remove_participant', { ...adm(code, token), p_pid: pid }),
    adminResetPin: (code, token, pid, pin) =>
      rpc('admin_reset_pin', { ...adm(code, token), p_pid: pid, p_pin: pin }),
    adminDraw: (code, token) => rpc('admin_draw', adm(code, token)),
    adminReveal: (code, token) => rpc('admin_reveal', adm(code, token)),
    adminSetMode: (code, token, mode) => rpc('admin_set_mode', { ...adm(code, token), p_mode: mode }),
    adminCloseManual: (code, token) => rpc('admin_close_manual', adm(code, token)),
    adminReopen: (code, token) => rpc('admin_reopen', adm(code, token)),
  }
}
