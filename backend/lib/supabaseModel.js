const crypto = require("crypto");
const { getSupabase } = require("../config/supabase");

const MODEL_REGISTRY = new Map();

function generateObjectId() {
  return crypto.randomBytes(12).toString("hex");
}

function toIdString(val) {
  if (val === null || val === undefined) return "";
  if (typeof val === "string") return val;
  if (typeof val === "object") {
    if (typeof val.toHexString === "function") return val.toHexString();
    if (val._id) return toIdString(val._id);
    if (val.id) return toIdString(val.id);
  }
  return String(val);
}

function getByPath(obj, pathStr) {
  if (!obj || !pathStr) return undefined;
  const parts = pathStr.split(".");
  let cur = obj;
  for (let i = 0; i < parts.length; i++) {
    if (cur === null || cur === undefined) return undefined;
    const part = parts[i];
    if (Array.isArray(cur)) {
      if (/^\d+$/.test(part)) {
        cur = cur[Number(part)];
      } else {
        const rest = parts.slice(i).join(".");
        return cur.map((item) => getByPath(item, rest));
      }
    } else {
      cur = cur[part];
    }
  }
  return cur;
}

function setByPath(obj, pathStr, value) {
  const parts = pathStr.split(".");
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    const p = parts[i];
    if (!cur[p] || typeof cur[p] !== "object") cur[p] = {};
    cur = cur[p];
  }
  cur[parts[parts.length - 1]] = value;
}

function unsetByPath(obj, pathStr) {
  const parts = pathStr.split(".");
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    if (!cur || typeof cur !== "object") return;
    cur = cur[parts[i]];
  }
  if (cur && typeof cur === "object") {
    delete cur[parts[parts.length - 1]];
  }
}

function normalizeComparable(v) {
  if (v instanceof Date) return v.getTime();
  if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v)) {
    const t = Date.parse(v);
    if (!Number.isNaN(t)) return t;
  }
  return v;
}

function equalsValue(actual, expected) {
  if (expected instanceof RegExp) {
    if (Array.isArray(actual)) return actual.some((a) => expected.test(String(a ?? "")));
    return expected.test(String(actual ?? ""));
  }
  if (Array.isArray(actual)) {
    return actual.some((a) => equalsValue(a, expected));
  }
  if (actual === expected) return true;
  if (actual === null || actual === undefined || expected === null || expected === undefined) {
    return actual == expected;
  }
  return toIdString(actual) === toIdString(expected);
}

function matchesCondition(actual, cond) {
  if (cond instanceof RegExp) {
    return equalsValue(actual, cond);
  }
  if (cond === null || typeof cond !== "object" || Array.isArray(cond) || cond instanceof Date) {
    return equalsValue(actual, cond);
  }

  const ops = Object.keys(cond);
  const isOperatorObj = ops.some((k) => k.startsWith("$"));
  if (!isOperatorObj) {
    return equalsValue(actual, cond);
  }

  for (const op of ops) {
    const target = cond[op];
    switch (op) {
      case "$eq":
        if (!equalsValue(actual, target)) return false;
        break;
      case "$ne":
        if (equalsValue(actual, target)) return false;
        break;
      case "$in": {
        const list = Array.isArray(target) ? target : [];
        if (Array.isArray(actual)) {
          if (!actual.some((a) => list.some((t) => equalsValue(a, t)))) return false;
        } else if (!list.some((t) => equalsValue(actual, t))) {
          return false;
        }
        break;
      }
      case "$nin": {
        const list = Array.isArray(target) ? target : [];
        if (Array.isArray(actual)) {
          if (actual.some((a) => list.some((t) => equalsValue(a, t)))) return false;
        } else if (list.some((t) => equalsValue(actual, t))) {
          return false;
        }
        break;
      }
      case "$gt":
        if (!(normalizeComparable(actual) > normalizeComparable(target))) return false;
        break;
      case "$gte":
        if (!(normalizeComparable(actual) >= normalizeComparable(target))) return false;
        break;
      case "$lt":
        if (!(normalizeComparable(actual) < normalizeComparable(target))) return false;
        break;
      case "$lte":
        if (!(normalizeComparable(actual) <= normalizeComparable(target))) return false;
        break;
      case "$exists": {
        const exists = actual !== undefined;
        if (Boolean(target) !== exists) return false;
        break;
      }
      case "$regex": {
        const flags = cond.$options || "";
        const re = target instanceof RegExp ? target : new RegExp(target, flags);
        if (!equalsValue(actual, re)) return false;
        break;
      }
      case "$options":
        break;
      default:
        break;
    }
  }
  return true;
}

function matchesFilter(doc, filter) {
  if (!filter || Object.keys(filter).length === 0) return true;

  for (const [key, value] of Object.entries(filter)) {
    if (key === "$or") {
      if (!Array.isArray(value) || !value.some((sub) => matchesFilter(doc, sub))) return false;
    } else if (key === "$and") {
      if (!Array.isArray(value) || !value.every((sub) => matchesFilter(doc, sub))) return false;
    } else if (key === "$nor") {
      if (Array.isArray(value) && value.some((sub) => matchesFilter(doc, sub))) return false;
    } else {
      const actual = getByPath(doc, key);
      if (!matchesCondition(actual, value)) return false;
    }
  }
  return true;
}

function applyUpdate(doc, update) {
  const next = JSON.parse(JSON.stringify(doc));
  if (!update || typeof update !== "object") return next;

  const hasOps = Object.keys(update).some((k) => k.startsWith("$"));
  if (!hasOps) {
    for (const [k, v] of Object.entries(update)) {
      if (k === "_id") continue;
      setByPath(next, k, v);
    }
    return next;
  }

  if (update.$set) {
    for (const [k, v] of Object.entries(update.$set)) {
      if (k === "_id") continue;
      setByPath(next, k, v);
    }
  }
  if (update.$unset) {
    for (const k of Object.keys(update.$unset)) {
      unsetByPath(next, k);
    }
  }
  if (update.$inc) {
    for (const [k, v] of Object.entries(update.$inc)) {
      const cur = Number(getByPath(next, k) || 0);
      setByPath(next, k, cur + Number(v || 0));
    }
  }
  if (update.$push) {
    for (const [k, v] of Object.entries(update.$push)) {
      const arr = Array.isArray(getByPath(next, k)) ? [...getByPath(next, k)] : [];
      if (v && typeof v === "object" && Array.isArray(v.$each)) {
        arr.push(...v.$each);
      } else {
        arr.push(v);
      }
      setByPath(next, k, arr);
    }
  }
  if (update.$addToSet) {
    for (const [k, v] of Object.entries(update.$addToSet)) {
      const arr = Array.isArray(getByPath(next, k)) ? [...getByPath(next, k)] : [];
      const toAdd = v && typeof v === "object" && Array.isArray(v.$each) ? v.$each : [v];
      for (const item of toAdd) {
        if (!arr.some((x) => equalsValue(x, item))) arr.push(item);
      }
      setByPath(next, k, arr);
    }
  }
  if (update.$pull) {
    for (const [k, cond] of Object.entries(update.$pull)) {
      const arr = Array.isArray(getByPath(next, k)) ? getByPath(next, k) : [];
      const filtered = arr.filter((item) => {
        if (cond && typeof cond === "object" && !Array.isArray(cond)) {
          return !matchesFilter(item, cond);
        }
        return !equalsValue(item, cond);
      });
      setByPath(next, k, filtered);
    }
  }

  return next;
}

function applySelect(doc, selectSpec) {
  if (!selectSpec || !doc) return doc;
  let fields = [];
  if (typeof selectSpec === "string") {
    fields = selectSpec.trim().split(/\s+/).filter(Boolean);
  } else if (typeof selectSpec === "object") {
    fields = Object.entries(selectSpec).map(([k, v]) => (v ? k : `-${k}`));
  }
  if (fields.length === 0) return doc;

  const excludes = fields.filter((f) => f.startsWith("-")).map((f) => f.slice(1));
  const includes = fields.filter((f) => !f.startsWith("-") && !f.startsWith("+"));
  const forceIncludes = fields.filter((f) => f.startsWith("+")).map((f) => f.slice(1));

  if (includes.length > 0) {
    const out = { _id: doc._id };
    for (const f of [...includes, ...forceIncludes]) {
      const val = getByPath(doc, f);
      if (val !== undefined) setByPath(out, f, val);
    }
    return out;
  }

  if (excludes.length > 0) {
    const out = JSON.parse(JSON.stringify(doc));
    for (const f of excludes) {
      unsetByPath(out, f);
    }
    return out;
  }

  return doc;
}

function sortDocs(docs, sortSpec) {
  if (!sortSpec) return docs;
  const entries =
    typeof sortSpec === "string"
      ? sortSpec
          .trim()
          .split(/\s+/)
          .filter(Boolean)
          .map((f) => (f.startsWith("-") ? [f.slice(1), -1] : [f, 1]))
      : Object.entries(sortSpec);

  if (entries.length === 0) return docs;

  return [...docs].sort((a, b) => {
    for (const [field, dirRaw] of entries) {
      const dir = dirRaw === -1 || dirRaw === "desc" || dirRaw === "descending" ? -1 : 1;
      const va = normalizeComparable(getByPath(a, field));
      const vb = normalizeComparable(getByPath(b, field));
      if (va === vb) continue;
      if (va === undefined || va === null) return 1;
      if (vb === undefined || vb === null) return -1;
      if (va < vb) return -1 * dir;
      if (va > vb) return 1 * dir;
    }
    return 0;
  });
}

function createSupabaseModel(modelName, tableName, options = {}) {
  const { columns = {}, defaults = {}, refs = {}, beforeSave = null, methods = {} } = options;

  function toRow(docInput) {
    const now = new Date().toISOString();
    const doc = { ...defaults, ...docInput };
    const id = toIdString(doc._id || doc.id) || generateObjectId();
    doc._id = id;
    if (!doc.createdAt) doc.createdAt = now;
    doc.updatedAt = now;

    if (typeof beforeSave === "function") {
      beforeSave(doc);
    }

    const row = {
      id,
      data: doc,
      created_at: doc.createdAt instanceof Date ? doc.createdAt.toISOString() : doc.createdAt,
      updated_at: now,
    };

    for (const [colName, fieldOrFn] of Object.entries(columns)) {
      if (typeof fieldOrFn === "function") {
        row[colName] = fieldOrFn(doc);
      } else {
        const val = getByPath(doc, fieldOrFn);
        if (val !== undefined) row[colName] = val;
      }
    }
    return { row, doc };
  }

  function fromRow(row) {
    if (!row) return null;
    const doc = row.data && typeof row.data === "object" ? { ...row.data } : {};
    doc._id = doc._id || row.id;
    if (!doc.createdAt && row.created_at) doc.createdAt = row.created_at;
    if (!doc.updatedAt && row.updated_at) doc.updatedAt = row.updated_at;
    return doc;
  }

  function attachDocMethods(doc) {
    if (!doc || typeof doc !== "object") return doc;
    Object.defineProperty(doc, "save", {
      enumerable: false,
      configurable: true,
      value: async function () {
        const { row, doc: saved } = toRow(this);
        const sb = getSupabase();
        const { error } = await sb.from(tableName).upsert(row, { onConflict: "id" });
        if (error) throw new Error(`Supabase save error (${tableName}): ${error.message}`);
        Object.assign(this, saved);
        return this;
      },
    });
    Object.defineProperty(doc, "toObject", {
      enumerable: false,
      configurable: true,
      value: function () {
        return JSON.parse(JSON.stringify(this));
      },
    });
    for (const [mName, mFn] of Object.entries(methods)) {
      Object.defineProperty(doc, mName, {
        enumerable: false,
        configurable: true,
        value: mFn,
      });
    }
    return doc;
  }

  async function fetchRows(filter = {}) {
    const sb = getSupabase();
    let query = sb.from(tableName).select("id, data, created_at, updated_at");

    // Push down simple direct equality filters on indexed columns when possible
    if (filter && typeof filter === "object") {
      if (typeof filter._id === "string" || typeof filter.id === "string") {
        query = query.eq("id", filter._id || filter.id);
      }
      for (const [colName, fieldOrFn] of Object.entries(columns)) {
        if (typeof fieldOrFn === "string" && filter[fieldOrFn] !== undefined) {
          const v = filter[fieldOrFn];
          if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") {
            query = query.eq(colName, v);
          }
        }
      }
    }

    const { data, error } = await query.limit(5000);
    if (error) throw new Error(`Supabase query error (${tableName}): ${error.message}`);
    const docs = (data || []).map(fromRow);
    return docs.filter((d) => matchesFilter(d, filter));
  }

  async function applyPopulates(docs, populates) {
    if (!populates.length || !docs.length) return docs;
    for (const pop of populates) {
      const pathStr = typeof pop === "string" ? pop : pop.path;
      const selectStr = typeof pop === "string" ? null : pop.select;
      const targetModelName = (typeof pop === "object" && pop.model) || refs[pathStr];
      const targetModel = MODEL_REGISTRY.get(targetModelName);
      if (!targetModel) continue;

      const ids = new Set();
      for (const d of docs) {
        const val = getByPath(d, pathStr);
        if (val && typeof val === "string") ids.add(val);
      }
      if (ids.size === 0) continue;

      const relatedDocs = await targetModel.find({ _id: { $in: Array.from(ids) } }).lean();
      const map = new Map(relatedDocs.map((r) => [toIdString(r._id), selectStr ? applySelect(r, selectStr) : r]));

      for (const d of docs) {
        const val = getByPath(d, pathStr);
        if (val && typeof val === "string" && map.has(val)) {
          setByPath(d, pathStr, map.get(val));
        }
      }
    }
    return docs;
  }

  class QueryBuilder {
    constructor(executor) {
      this._executor = executor;
      this._sort = null;
      this._select = null;
      this._skip = 0;
      this._limit = null;
      this._populates = [];
      this._lean = false;
    }
    sort(s) {
      this._sort = s;
      return this;
    }
    select(s) {
      this._select = s;
      return this;
    }
    skip(n) {
      this._skip = Math.max(0, Number(n) || 0);
      return this;
    }
    limit(n) {
      this._limit = Number(n);
      return this;
    }
    populate(pathOrObj, selectStr) {
      if (typeof pathOrObj === "string") {
        this._populates.push({ path: pathOrObj, select: selectStr || null });
      } else if (pathOrObj && typeof pathOrObj === "object") {
        this._populates.push(pathOrObj);
      }
      return this;
    }
    lean() {
      this._lean = true;
      return this;
    }
    async exec() {
      return this._executor(this);
    }
    then(resolve, reject) {
      return this.exec().then(resolve, reject);
    }
    catch(reject) {
      return this.exec().catch(reject);
    }
  }

  function Model(doc = {}) {
    if (!(this instanceof Model)) {
      return new Model(doc);
    }
    Object.assign(this, { ...defaults, ...doc });
    if (!this._id) this._id = generateObjectId();
    return attachDocMethods(this);
  }

  Model.modelName = modelName;
  Model.tableName = tableName;

  Model.find = (filter = {}) =>
    new QueryBuilder(async (qb) => {
      let docs = await fetchRows(filter);
      if (qb._sort) docs = sortDocs(docs, qb._sort);
      if (qb._skip) docs = docs.slice(qb._skip);
      if (qb._limit !== null && !Number.isNaN(qb._limit)) docs = docs.slice(0, qb._limit);
      if (qb._populates.length) docs = await applyPopulates(docs, qb._populates);
      if (qb._select) docs = docs.map((d) => applySelect(d, qb._select));
      return qb._lean ? docs : docs.map(attachDocMethods);
    });

  Model.findOne = (filter = {}) =>
    new QueryBuilder(async (qb) => {
      let docs = await fetchRows(filter);
      if (qb._sort) docs = sortDocs(docs, qb._sort);
      let doc = docs[0] || null;
      if (!doc) return null;
      if (qb._populates.length) {
        await applyPopulates([doc], qb._populates);
      }
      if (qb._select) doc = applySelect(doc, qb._select);
      return qb._lean ? doc : attachDocMethods(doc);
    });

  Model.findById = (id) => {
    const idStr = toIdString(id);
    if (!idStr) return new QueryBuilder(async () => null);
    return Model.findOne({ _id: idStr });
  };

  Model.create = async (input) => {
    const sb = getSupabase();
    if (Array.isArray(input)) {
      const prepared = input.map((item) => toRow(item));
      const { error } = await sb.from(tableName).insert(prepared.map((p) => p.row));
      if (error) throw new Error(`Supabase create error (${tableName}): ${error.message}`);
      return prepared.map((p) => attachDocMethods(p.doc));
    }
    const { row, doc } = toRow(input);
    const { error } = await sb.from(tableName).insert(row);
    if (error) throw new Error(`Supabase create error (${tableName}): ${error.message}`);
    return attachDocMethods(doc);
  };

  Model.insertMany = async (items = []) => {
    if (!items.length) return [];
    const sb = getSupabase();
    const prepared = items.map((item) => toRow(item));
    const { error } = await sb.from(tableName).upsert(prepared.map((p) => p.row), { onConflict: "id" });
    if (error) throw new Error(`Supabase insertMany error (${tableName}): ${error.message}`);
    return prepared.map((p) => attachDocMethods(p.doc));
  };

  Model.findOneAndUpdate = (filter, update, opts = {}) =>
    new QueryBuilder(async (qb) => {
      const docs = await fetchRows(filter);
      let target = docs[0] || null;
      if (!target && opts.upsert) {
        const base = {};
        for (const [k, v] of Object.entries(filter || {})) {
          if (!k.startsWith("$") && (typeof v !== "object" || v === null)) {
            setByPath(base, k, v);
          }
        }
        target = applyUpdate(base, update);
      } else if (!target) {
        return null;
      } else {
        target = applyUpdate(target, update);
      }

      const { row, doc: saved } = toRow(target);
      const sb = getSupabase();
      const { error } = await sb.from(tableName).upsert(row, { onConflict: "id" });
      if (error) throw new Error(`Supabase update error (${tableName}): ${error.message}`);

      let result = saved;
      if (qb._populates.length) await applyPopulates([result], qb._populates);
      if (qb._select) result = applySelect(result, qb._select);
      return qb._lean ? result : attachDocMethods(result);
    });

  Model.findByIdAndUpdate = (id, update, opts = {}) =>
    Model.findOneAndUpdate({ _id: toIdString(id) }, update, opts);

  Model.updateOne = async (filter, update, opts = {}) => {
    const docs = await fetchRows(filter);
    let target = docs[0] || null;
    if (!target && opts.upsert) {
      const base = {};
      for (const [k, v] of Object.entries(filter || {})) {
        if (!k.startsWith("$") && (typeof v !== "object" || v === null)) {
          setByPath(base, k, v);
        }
      }
      target = applyUpdate(base, update);
    } else if (!target) {
      return { matchedCount: 0, modifiedCount: 0 };
    } else {
      target = applyUpdate(target, update);
    }

    const { row } = toRow(target);
    const sb = getSupabase();
    const { error } = await sb.from(tableName).upsert(row, { onConflict: "id" });
    if (error) throw new Error(`Supabase updateOne error (${tableName}): ${error.message}`);
    return { matchedCount: 1, modifiedCount: 1 };
  };

  Model.updateMany = async (filter, update) => {
    const docs = await fetchRows(filter);
    if (!docs.length) return { matchedCount: 0, modifiedCount: 0 };
    const rows = docs.map((d) => toRow(applyUpdate(d, update)).row);
    const sb = getSupabase();
    const { error } = await sb.from(tableName).upsert(rows, { onConflict: "id" });
    if (error) throw new Error(`Supabase updateMany error (${tableName}): ${error.message}`);
    return { matchedCount: docs.length, modifiedCount: docs.length };
  };

  Model.findOneAndDelete = async (filter) => {
    const docs = await fetchRows(filter);
    const target = docs[0] || null;
    if (!target) return null;
    const sb = getSupabase();
    const { error } = await sb.from(tableName).delete().eq("id", target._id);
    if (error) throw new Error(`Supabase delete error (${tableName}): ${error.message}`);
    return target;
  };

  Model.findByIdAndDelete = (id) => Model.findOneAndDelete({ _id: toIdString(id) });

  Model.deleteOne = async (filter) => {
    const deleted = await Model.findOneAndDelete(filter);
    return { deletedCount: deleted ? 1 : 0 };
  };

  Model.deleteMany = async (filter = {}) => {
    const docs = await fetchRows(filter);
    if (!docs.length) return { deletedCount: 0 };
    const ids = docs.map((d) => d._id);
    const sb = getSupabase();
    const { error } = await sb.from(tableName).delete().in("id", ids);
    if (error) throw new Error(`Supabase deleteMany error (${tableName}): ${error.message}`);
    return { deletedCount: ids.length };
  };

  Model.countDocuments = async (filter = {}) => {
    const docs = await fetchRows(filter);
    return docs.length;
  };

  Model.distinct = async (field, filter = {}) => {
    const docs = await fetchRows(filter);
    const set = new Set();
    for (const d of docs) {
      const val = getByPath(d, field);
      if (Array.isArray(val)) {
        val.forEach((v) => v !== undefined && v !== null && set.add(v));
      } else if (val !== undefined && val !== null) {
        set.add(val);
      }
    }
    return Array.from(set);
  };

  Model.aggregate = async (pipeline = []) => {
    let rows = await fetchRows({});
    for (const stage of pipeline) {
      if (stage.$match) {
        rows = rows.filter((d) => matchesFilter(d, stage.$match));
      } else if (stage.$group) {
        const { _id: idExpr, ...accumulators } = stage.$group;
        const groups = new Map();
        for (const doc of rows) {
          let groupKeyVal = null;
          if (typeof idExpr === "string" && idExpr.startsWith("$")) {
            groupKeyVal = getByPath(doc, idExpr.slice(1));
          } else if (idExpr && typeof idExpr === "object") {
            groupKeyVal = {};
            for (const [k, expr] of Object.entries(idExpr)) {
              groupKeyVal[k] = typeof expr === "string" && expr.startsWith("$")
                ? getByPath(doc, expr.slice(1))
                : expr;
            }
          }
          const keyStr = JSON.stringify(groupKeyVal);
          if (!groups.has(keyStr)) {
            const init = { _id: groupKeyVal };
            for (const field of Object.keys(accumulators)) init[field] = 0;
            groups.set(keyStr, init);
          }
          const acc = groups.get(keyStr);
          for (const [field, expr] of Object.entries(accumulators)) {
            if (expr.$sum !== undefined) {
              if (typeof expr.$sum === "number") {
                acc[field] += expr.$sum;
              } else if (typeof expr.$sum === "string" && expr.$sum.startsWith("$")) {
                acc[field] += Number(getByPath(doc, expr.$sum.slice(1)) || 0);
              }
            }
          }
        }
        rows = Array.from(groups.values());
      } else if (stage.$sort) {
        rows = sortDocs(rows, stage.$sort);
      } else if (stage.$limit) {
        rows = rows.slice(0, stage.$limit);
      } else if (stage.$skip) {
        rows = rows.slice(stage.$skip);
      }
    }
    return rows;
  };

  MODEL_REGISTRY.set(modelName, Model);
  return Model;
}

module.exports = {
  createSupabaseModel,
  generateObjectId,
  MODEL_REGISTRY,
};
