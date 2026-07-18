// Local Mock Supabase Client to bypass external Supabase network calls
export const supabase = {
  auth: {
    signOut: async () => {
      localStorage.removeItem('z-token');
      localStorage.removeItem('z-user');
      return { error: null };
    }
  }
};
