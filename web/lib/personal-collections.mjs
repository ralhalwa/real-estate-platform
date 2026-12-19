// The workspace can see records belonging to other people. Personal tabs
// use the sender's identity regardless of assignment or management rights.
export function personalCollections(userId, listings, favoriteIds, leads) {
 if (!userId) return {savedProperties: [], sentInquiries: []};
 const saved = new Set(favoriteIds);
 return {
  savedProperties: listings.filter(home => home.approval_status === 'approved' && saved.has(home.id)),
  sentInquiries: leads.filter(lead => lead.customer_user_id === userId)
   .map(lead => lead.demo_reply && lead.status === 'new' ? {...lead,status:'contacted'} : lead),
 };
}

export function togglePreviewFavorite(accounts, userId, listingId) {
 const ids = accounts[userId] ?? [];
 return {...accounts, [userId]: ids.includes(listingId)
  ? ids.filter(id => id !== listingId)
  : [...ids, listingId]};
}
