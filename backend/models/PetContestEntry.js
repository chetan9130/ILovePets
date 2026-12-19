const { createSupabaseModel } = require("../lib/supabaseModel");

module.exports = createSupabaseModel("PetContestEntry", "pet_contest_entries", {
  columns: {
    owner_name: "ownerName",
    email: "email",
    pet_name: "petName",
    city_state: "cityState",
    story: "story",
    photo_url: "photoUrl",
    photo_public_id: "photoPublicId",
    votes: (d) => Number(d.votes || 0),
    status: "status",
  },
  defaults: {
    votes: 0,
    status: "approved",
    photoUrl: "",
    photoPublicId: "",
  },
});
