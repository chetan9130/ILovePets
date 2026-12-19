const { createSupabaseModel } = require("../lib/supabaseModel");

module.exports = createSupabaseModel("Pet", "pets", {
  columns: {
    owner_id: "ownerId",
    name: "name",
    type: "type",
    breed: "breed",
    is_for_adoption: (d) => Boolean(d.isForAdoption),
    posted_for_breeding: (d) => Boolean(d.postedForBreeding),
  },
  defaults: {
    isForAdoption: false,
    postedForBreeding: false,
  },
});
