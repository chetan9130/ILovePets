const { createSupabaseModel } = require("../lib/supabaseModel");

module.exports = createSupabaseModel("User", "users", {
  columns: {
    email: "email",
    phone: "phone",
    first_name: "firstName",
    last_name: "lastName",
    role: "role",
  },
  defaults: {
    role: "user",
    isVerified: false,
    isEmailVerified: false,
    isPhoneVerified: false,
    failedLoginAttempts: 0,
  },
  methods: {
    isLocked() {
      if (!this.accountLockedUntil) return false;
      const until = typeof this.accountLockedUntil === "number"
        ? this.accountLockedUntil
        : new Date(this.accountLockedUntil).getTime();
      return until > Date.now();
    },
  },
});
