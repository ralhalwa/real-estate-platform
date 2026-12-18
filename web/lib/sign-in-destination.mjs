// A null destination keeps the property a customer was viewing.
export function signInDestination(hasWorkspace, mobile, viewingProperty) {
 if (hasWorkspace && !mobile) return 'home';
 return viewingProperty ? null : 'dashboard';
}
