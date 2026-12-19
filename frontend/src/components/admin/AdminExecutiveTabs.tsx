import React, { useState } from "react";
import {
  BookOpen,
  Check,
  Copy,
  Download,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  Users,
  X,
} from "lucide-react";
import axios from "@/lib/axios";
import { useToast } from "@/hooks/use-toast";

interface AdminExecutiveTabsProps {
  activeTab: "products" | "blogs" | "media" | "customers";
  products: any[];
  setProducts: React.Dispatch<React.SetStateAction<any[]>>;
  articles: any[];
  setArticles: React.Dispatch<React.SetStateAction<any[]>>;
  mediaAssets: any[];
  mediaTotal: number;
  setMediaAssets: React.Dispatch<React.SetStateAction<any[]>>;
  customers: any[];
  onDownloadCSV: (rows: any[], name: string, cols: { header: string; key: (r: any) => any }[]) => void;
  onRefresh: () => void;
}

export const AdminExecutiveTabs: React.FC<AdminExecutiveTabsProps> = ({
  activeTab,
  products,
  setProducts,
  articles,
  setArticles,
  mediaAssets,
  mediaTotal,
  setMediaAssets,
  customers,
  onDownloadCSV,
}) => {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Product modal state
  const [showProductModal, setShowProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any | null>(null);
  const [prodForm, setProdForm] = useState({
    name: "",
    category: "Food",
    price: "",
    stock: "25",
    imageUrl: "",
    description: "",
  });

  // Article / SEO edit modal state
  const [showArticleModal, setShowArticleModal] = useState(false);
  const [editingArticle, setEditingArticle] = useState<any | null>(null);
  const [artForm, setArtForm] = useState({
    title: "",
    categorySlug: "dogs",
    categoryName: "Dogs",
    seoTitle: "",
    seoDescription: "",
    featuredImageUrl: "",
    status: "published",
    contentHtml: "",
  });

  // Media upload state
  const [uploadingMedia, setUploadingMedia] = useState(false);

  /* ================= PRODUCTS HANDLERS ================= */
  const openCreateProduct = () => {
    setEditingProduct(null);
    setProdForm({ name: "", category: "Food", price: "", stock: "25", imageUrl: "", description: "" });
    setShowProductModal(true);
  };

  const openEditProduct = (p: any) => {
    setEditingProduct(p);
    setProdForm({
      name: p.name || "",
      category: p.category || "Food",
      price: String(p.price ?? ""),
      stock: String(p.stock ?? 0),
      imageUrl: p.imageUrl || "",
      description: p.description || "",
    });
    setShowProductModal(true);
  };

  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingProduct) {
        const res = await axios.patch(`/admin/products/${editingProduct._id}`, prodForm);
        if (res.data?.product) {
          setProducts((prev) => prev.map((p) => (p._id === editingProduct._id ? res.data.product : p)));
        }
        toast({ title: "Product updated" });
      } else {
        const res = await axios.post("/admin/products", prodForm);
        if (res.data?.product) {
          setProducts((prev) => [res.data.product, ...prev]);
        }
        toast({ title: "Product created" });
      }
      setShowProductModal(false);
    } catch (err: any) {
      toast({
        title: "Failed to save product",
        description: err?.response?.data?.message || "Please check fields.",
        variant: "destructive",
      });
    }
  };

  const toggleProductActive = async (p: any) => {
    try {
      const res = await axios.patch(`/admin/products/${p._id}`, { isActive: p.isActive === false });
      if (res.data?.product) {
        setProducts((prev) => prev.map((item) => (item._id === p._id ? res.data.product : item)));
      }
      toast({ title: p.isActive === false ? "Product published" : "Product unpublished" });
    } catch {
      toast({ title: "Could not update status", variant: "destructive" });
    }
  };

  const deleteProduct = async (id: string) => {
    if (!window.confirm("Delete this product permanently?")) return;
    try {
      await axios.delete(`/admin/products/${id}`);
      setProducts((prev) => prev.filter((p) => p._id !== id));
      toast({ title: "Product deleted" });
    } catch {
      toast({ title: "Failed to delete product", variant: "destructive" });
    }
  };

  /* ================= ARTICLES & SEO HANDLERS ================= */
  const openCreateArticle = () => {
    setEditingArticle(null);
    setArtForm({
      title: "",
      categorySlug: "dogs",
      categoryName: "Dogs",
      seoTitle: "",
      seoDescription: "",
      featuredImageUrl: "",
      status: "published",
      contentHtml: "<p></p>",
    });
    setShowArticleModal(true);
  };

  const openEditArticle = (a: any) => {
    setEditingArticle(a);
    setArtForm({
      title: a.title || "",
      categorySlug: a.categorySlug || "dogs",
      categoryName: a.categoryName || "Dogs",
      seoTitle: a.seo?.title || "",
      seoDescription: a.seo?.description || "",
      featuredImageUrl: a.featuredImage?.url || "",
      status: a.status || "published",
      contentHtml: a.contentHtml || "",
    });
    setShowArticleModal(true);
  };

  const saveArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    const catNames: Record<string, string> = {
      "dog-breeds": "Dog Breeds",
      "cat-breeds": "Cat Breeds",
      dogs: "Dogs",
      cats: "Cats",
      "pet-rescue": "Pet Rescue & Stories",
      policies: "Community & Policies",
    };
    const payload = { ...artForm, categoryName: catNames[artForm.categorySlug] || artForm.categoryName };
    try {
      if (editingArticle) {
        const res = await axios.patch(`/admin/articles/${editingArticle._id}`, payload);
        if (res.data?.article) {
          setArticles((prev) => prev.map((a) => (a._id === editingArticle._id ? res.data.article : a)));
        }
        toast({ title: "Article & SEO updated" });
      } else {
        const res = await axios.post("/admin/articles", payload);
        if (res.data?.article) {
          setArticles((prev) => [res.data.article, ...prev]);
        }
        toast({ title: "Article published" });
      }
      setShowArticleModal(false);
    } catch (err: any) {
      toast({
        title: "Failed to save article",
        description: err?.response?.data?.message || "Please check required fields.",
        variant: "destructive",
      });
    }
  };

  const deleteArticle = async (id: string) => {
    if (!window.confirm("Delete this article permanently?")) return;
    try {
      await axios.delete(`/admin/articles/${id}`);
      setArticles((prev) => prev.filter((a) => a._id !== id));
      toast({ title: "Article deleted" });
    } catch {
      toast({ title: "Failed to delete article", variant: "destructive" });
    }
  };

  /* ================= MEDIA HANDLERS ================= */
  const handleMediaUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingMedia(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("alt", file.name.replace(/\.[^.]+$/, ""));
      const res = await axios.post("/admin/media/upload", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      if (res.data?.asset) {
        setMediaAssets((prev) => [res.data.asset, ...prev]);
      }
      toast({ title: "Image uploaded to Cloudinary" });
    } catch {
      toast({ title: "Upload failed", variant: "destructive" });
    } finally {
      setUploadingMedia(false);
      e.target.value = "";
    }
  };

  const copyMediaUrl = async (id: string, url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {}
  };

  const q = search.trim().toLowerCase();

  return (
    <div className="space-y-6">
      {/* ================= PRODUCTS TAB ================= */}
      {activeTab === "products" && (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Package className="text-brand-600" size={22} /> Store Products (USD)
              </h2>
              <p className="text-xs text-slate-500">Create, edit pricing/stock, publish/unpublish, and manage your pet store catalog.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search products..."
                  className="pl-8 pr-3 py-2 text-xs rounded-xl border border-slate-200 bg-white outline-none focus:border-brand-600"
                />
              </div>
              <button
                onClick={openCreateProduct}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-bold hover:bg-brand-700"
              >
                <Plus size={14} /> Add Product
              </button>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 text-[10px] font-black uppercase tracking-wider text-slate-400 border-b border-slate-100">
                    <th className="p-4 pl-6">Product</th>
                    <th className="p-4">Category</th>
                    <th className="p-4">Price (USD)</th>
                    <th className="p-4">Stock</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 pr-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs font-medium">
                  {products
                    .filter((p) => !q || `${p.name} ${p.category}`.toLowerCase().includes(q))
                    .map((p) => (
                      <tr key={p._id} className="hover:bg-slate-50/60">
                        <td className="p-4 pl-6">
                          <div className="flex items-center gap-3">
                            <img
                              src={p.imageUrl || "/placeholder.svg"}
                              alt={p.name}
                              className="w-11 h-11 rounded-xl object-contain bg-slate-50 border border-slate-200 p-1"
                            />
                            <span className="font-bold text-slate-900">{p.name}</span>
                          </div>
                        </td>
                        <td className="p-4 text-slate-600">{p.category}</td>
                        <td className="p-4 font-extrabold text-brand-600">${Number(p.price || 0).toFixed(2)}</td>
                        <td className="p-4 font-mono">{p.stock}</td>
                        <td className="p-4">
                          <button
                            onClick={() => toggleProductActive(p)}
                            className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${
                              p.isActive !== false ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-500"
                            }`}
                          >
                            {p.isActive !== false ? "Published" : "Draft"}
                          </button>
                        </td>
                        <td className="p-4 pr-6 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              onClick={() => openEditProduct(p)}
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                              title="Edit"
                            >
                              <Pencil size={13} />
                            </button>
                            <button
                              onClick={() => deleteProduct(p._id)}
                              className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600"
                              title="Delete"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ================= BLOGS & SEO TAB ================= */}
      {activeTab === "blogs" && (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                <BookOpen className="text-brand-600" size={22} /> Blogs, Breed Guides &amp; SEO ({articles.length})
              </h2>
              <p className="text-xs text-slate-500">Manage all migrated breed guides, blog posts, SEO titles, meta descriptions, and sitemap pages.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search guides & SEO..."
                  className="pl-8 pr-3 py-2 text-xs rounded-xl border border-slate-200 bg-white outline-none focus:border-brand-600"
                />
              </div>
              <a
                href="/sitemap.xml"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                <ExternalLink size={13} /> Sitemap.xml
              </a>
              <button
                onClick={openCreateArticle}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-bold hover:bg-brand-700"
              >
                <Plus size={14} /> New Article
              </button>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 text-[10px] font-black uppercase tracking-wider text-slate-400 border-b border-slate-100">
                    <th className="p-4 pl-6">Article / Breed Guide</th>
                    <th className="p-4">Category</th>
                    <th className="p-4">SEO Title &amp; Route</th>
                    <th className="p-4">Views</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 pr-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs font-medium">
                  {articles
                    .filter((a) => !q || `${a.title} ${a.categoryName} ${a.slug}`.toLowerCase().includes(q))
                    .map((a) => (
                      <tr key={a._id} className="hover:bg-slate-50/60">
                        <td className="p-4 pl-6">
                          <div className="flex items-center gap-3">
                            <img
                              src={a.featuredImage?.url || "/brand/hero.webp"}
                              alt={a.title}
                              className="w-12 h-9 rounded-lg object-cover border border-slate-200"
                            />
                            <div>
                              <p className="font-bold text-slate-900 line-clamp-1">{a.title}</p>
                              <span className="text-[10px] text-slate-400">{a.readingTimeMinutes || 1} min read</span>
                            </div>
                          </div>
                        </td>
                        <td className="p-4">
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-bold text-[10px] uppercase">
                            {a.categoryName}
                          </span>
                        </td>
                        <td className="p-4 max-w-xs">
                          <p className="font-semibold text-slate-800 line-clamp-1">{a.seo?.title}</p>
                          <a
                            href={a.seo?.canonicalPath || `/articles/${a.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[10px] text-brand-600 hover:underline"
                          >
                            {a.seo?.canonicalPath || `/articles/${a.slug}`}
                          </a>
                        </td>
                        <td className="p-4 font-mono">{a.views || 0}</td>
                        <td className="p-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                              a.status === "published" ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {a.status}
                          </span>
                        </td>
                        <td className="p-4 pr-6 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              onClick={() => openEditArticle(a)}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px]"
                            >
                              Edit / SEO
                            </button>
                            <button
                              onClick={() => deleteArticle(a._id)}
                              className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600"
                              title="Delete"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ================= MEDIA LIBRARY TAB ================= */}
      {activeTab === "media" && (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                <ImageIcon className="text-brand-600" size={22} /> Media Library ({mediaTotal} Cloudinary Assets)
              </h2>
              <p className="text-xs text-slate-500">Browse migrated Cloudinary images, copy CDN URLs, or upload new media.</p>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-bold hover:bg-brand-700">
              {uploadingMedia ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
              {uploadingMedia ? "Uploading..." : "Upload Image"}
              <input type="file" accept="image/*" onChange={handleMediaUpload} className="hidden" disabled={uploadingMedia} />
            </label>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {mediaAssets.map((m) => (
              <div key={m._id} className="group rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs">
                <div className="aspect-square bg-slate-50 overflow-hidden">
                  <img src={m.cloudinaryUrl} alt={m.alt || "Media"} loading="lazy" className="w-full h-full object-cover" />
                </div>
                <div className="p-2 flex items-center justify-between gap-1">
                  <span className="text-[10px] text-slate-500 truncate">{m.alt || m.cloudinaryPublicId}</span>
                  <button
                    onClick={() => copyMediaUrl(m._id, m.cloudinaryUrl)}
                    className="p-1 rounded hover:bg-slate-100 text-slate-600 shrink-0"
                    title="Copy Cloudinary URL"
                  >
                    {copiedId === m._id ? <Check size={12} className="text-green-600" /> : <Copy size={12} />}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* ================= CUSTOMERS CRM TAB ================= */}
      {activeTab === "customers" && (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Users className="text-brand-600" size={22} /> Customer CRM ({customers.length})
              </h2>
              <p className="text-xs text-slate-500">All registered ILovePets customer accounts stored in Supabase.</p>
            </div>
            <button
              onClick={() =>
                onDownloadCSV(customers, "ilovepets_customers", [
                  { header: "First Name", key: (c) => c.firstName || "" },
                  { header: "Last Name", key: (c) => c.lastName || "" },
                  { header: "Email", key: (c) => c.email || "" },
                  { header: "Phone", key: (c) => c.phone || "" },
                  { header: "Joined", key: (c) => c.createdAt || "" },
                ])
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800"
            >
              <Download size={14} /> Export Customers CSV
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 text-[10px] font-black uppercase tracking-wider text-slate-400 border-b border-slate-100">
                    <th className="p-4 pl-6">Customer</th>
                    <th className="p-4">Email</th>
                    <th className="p-4">Phone</th>
                    <th className="p-4 pr-6">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs font-medium">
                  {customers.map((c) => (
                    <tr key={c._id} className="hover:bg-slate-50/60">
                      <td className="p-4 pl-6 font-bold text-slate-900">
                        {[c.firstName, c.lastName].filter(Boolean).join(" ") || "Pet Parent"}
                      </td>
                      <td className="p-4 text-slate-600">{c.email || "—"}</td>
                      <td className="p-4 font-mono text-slate-600">{c.phone || "—"}</td>
                      <td className="p-4 pr-6 text-slate-500">
                        {c.createdAt ? new Date(c.createdAt).toLocaleDateString() : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ================= PRODUCT MODAL ================= */}
      {showProductModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setShowProductModal(false)}>
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={saveProduct}
            className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-lg font-extrabold">{editingProduct ? "Edit Product" : "Add New Product (USD)"}</h3>
              <button type="button" onClick={() => setShowProductModal(false)}><X size={18} /></button>
            </div>
            <input
              required
              placeholder="Product Name"
              value={prodForm.name}
              onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}
              className="w-full rounded-lg border px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-3 gap-3">
              <select
                value={prodForm.category}
                onChange={(e) => setProdForm({ ...prodForm, category: e.target.value })}
                className="rounded-lg border px-3 py-2 text-sm"
              >
                {["Food", "Toys", "Accessories", "Grooming", "Health"].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <input
                required
                type="number"
                step="0.01"
                placeholder="Price ($)"
                value={prodForm.price}
                onChange={(e) => setProdForm({ ...prodForm, price: e.target.value })}
                className="rounded-lg border px-3 py-2 text-sm"
              />
              <input
                required
                type="number"
                placeholder="Stock"
                value={prodForm.stock}
                onChange={(e) => setProdForm({ ...prodForm, stock: e.target.value })}
                className="rounded-lg border px-3 py-2 text-sm"
              />
            </div>
            <input
              placeholder="Cloudinary Image URL"
              value={prodForm.imageUrl}
              onChange={(e) => setProdForm({ ...prodForm, imageUrl: e.target.value })}
              className="w-full rounded-lg border px-3 py-2 text-sm"
            />
            <textarea
              rows={3}
              placeholder="Product Description"
              value={prodForm.description}
              onChange={(e) => setProdForm({ ...prodForm, description: e.target.value })}
              className="w-full rounded-lg border px-3 py-2 text-sm"
            />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-brand-600 text-white font-bold text-sm hover:bg-brand-700">
              {editingProduct ? "Save Changes" : "Create Product"}
            </button>
          </form>
        </div>
      )}

      {/* ================= ARTICLE & SEO MODAL ================= */}
      {showArticleModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setShowArticleModal(false)}>
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={saveArticle}
            className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-lg font-extrabold">{editingArticle ? "Edit Article & SEO" : "New Blog / Breed Guide"}</h3>
              <button type="button" onClick={() => setShowArticleModal(false)}><X size={18} /></button>
            </div>
            <input
              required
              placeholder="Article Title"
              value={artForm.title}
              onChange={(e) => setArtForm({ ...artForm, title: e.target.value })}
              className="w-full rounded-lg border px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={artForm.categorySlug}
                onChange={(e) => setArtForm({ ...artForm, categorySlug: e.target.value })}
                className="rounded-lg border px-3 py-2 text-sm"
              >
                <option value="dog-breeds">Dog Breeds</option>
                <option value="cat-breeds">Cat Breeds</option>
                <option value="dogs">Dogs</option>
                <option value="cats">Cats</option>
                <option value="pet-rescue">Pet Rescue &amp; Stories</option>
                <option value="policies">Community &amp; Policies</option>
              </select>
              <select
                value={artForm.status}
                onChange={(e) => setArtForm({ ...artForm, status: e.target.value })}
                className="rounded-lg border px-3 py-2 text-sm"
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </select>
            </div>
            <input
              placeholder="SEO Title (50–65 chars)"
              value={artForm.seoTitle}
              onChange={(e) => setArtForm({ ...artForm, seoTitle: e.target.value })}
              className="w-full rounded-lg border px-3 py-2 text-sm"
            />
            <textarea
              rows={2}
              placeholder="SEO Meta Description (140–160 chars)"
              value={artForm.seoDescription}
              onChange={(e) => setArtForm({ ...artForm, seoDescription: e.target.value })}
              className="w-full rounded-lg border px-3 py-2 text-sm"
            />
            <input
              placeholder="Featured Image URL (Cloudinary)"
              value={artForm.featuredImageUrl}
              onChange={(e) => setArtForm({ ...artForm, featuredImageUrl: e.target.value })}
              className="w-full rounded-lg border px-3 py-2 text-sm"
            />
            <textarea
              rows={6}
              required
              placeholder="Article HTML Content"
              value={artForm.contentHtml}
              onChange={(e) => setArtForm({ ...artForm, contentHtml: e.target.value })}
              className="w-full rounded-lg border px-3 py-2 text-xs font-mono"
            />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-brand-600 text-white font-bold text-sm hover:bg-brand-700">
              {editingArticle ? "Save Article & SEO" : "Publish Article"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default AdminExecutiveTabs;
