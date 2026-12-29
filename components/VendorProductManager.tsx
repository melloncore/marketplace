"use client";
import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { FiEdit2, FiPlus, FiTrash2, FiUpload } from "react-icons/fi";
import { CATEGORIES, SPEC_LABELS, naira } from "@/lib/products";
import type { Category } from "@/lib/types";
import { vendorApi, type VendorProduct, type VendorProductInput } from "@/lib/api/vendor";

const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

interface ProductFormState {
  category: Category;
  brand: string;
  name: string;
  price: string;
  stock: string;
  specs: Record<string, string>;
  imageUrl: string | null;
  imageAlt: string | null;
}

function buildSpecs(category: Category, source?: Record<string, string> | null): Record<string, string> {
  const specs: Record<string, string> = {};
  for (const key of Object.keys(SPEC_LABELS[category])) specs[key] = source?.[key] ?? "";
  return specs;
}

function normalizeSpecs(category: Category, specs: Record<string, string>): Record<string, string> {
  const normalized: Record<string, string> = {};
  for (const key of Object.keys(SPEC_LABELS[category])) {
    const value = specs[key]?.trim();
    if (value) normalized[key] = value;
  }
  return normalized;
}

const EMPTY_FORM: ProductFormState = {
  category: "laptop",
  brand: "",
  name: "",
  price: "",
  stock: "",
  specs: buildSpecs("laptop"),
  imageUrl: null,
  imageAlt: null,
};

const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-ink/20 bg-white px-4 py-2.5 text-sm font-semibold hover:border-ink disabled:cursor-not-allowed disabled:opacity-50";
const fieldLabel = "mb-1 block text-xs font-semibold text-ink/70";
const fieldInput = "input";

export default function VendorProductManager() {
  const queryClient = useQueryClient();
  const productsQuery = useQuery({
    queryKey: ["vendor", "products"],
    queryFn: vendorApi.listProducts,
  });
  const products = productsQuery.data ?? [];

  const fileInput = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [formError, setFormError] = useState("");

  function resetForm() {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setFormError("");
  }

  function changeCategory(category: Category) {
    setForm((current) => ({
      ...current,
      category,
      specs: buildSpecs(category, current.specs),
    }));
  }

  function editProduct(product: VendorProduct) {
    setEditingId(product.id);
    setForm({
      category: product.category,
      brand: product.brand,
      name: product.name,
      price: String(product.price),
      stock: String(product.stock),
      specs: buildSpecs(product.category, product.specs),
      imageUrl: product.imageUrl,
      imageAlt: product.imageAlt,
    });
    setFormError("");
    if (typeof window.scrollTo === "function") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  async function uploadImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!IMAGE_TYPES.has(file.type) || file.size === 0 || file.size > MAX_IMAGE_BYTES) {
      setFormError("Choose a JPEG, PNG, WebP, or AVIF image no larger than 5 MB.");
      return;
    }

    setIsUploading(true);
    setFormError("");
    try {
      const uploaded = await vendorApi.uploadImage(file);
      setForm((current) => ({
        ...current,
        imageUrl: uploaded.url,
        imageAlt:
          current.imageAlt ||
          current.name.trim() ||
          file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "),
      }));
      toast.success("Product image uploaded.");
    } catch (cause) {
      setFormError(cause instanceof Error ? cause.message : "Could not upload the image.");
    } finally {
      setIsUploading(false);
    }
  }

  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");

    const price = Number(form.price);
    const stock = Number(form.stock);
    if (!form.name.trim()) {
      setFormError("Enter a product name.");
      return;
    }
    if (!form.brand.trim()) {
      setFormError("Enter a brand.");
      return;
    }
    if (!Number.isInteger(price) || price < 1) {
      setFormError("Enter a price of at least ₦1.");
      return;
    }
    if (!Number.isInteger(stock) || stock < 0) {
      setFormError("Enter a stock quantity of 0 or more.");
      return;
    }
    if (form.imageUrl && !form.imageAlt?.trim()) {
      setFormError("Add alternative text describing the product image.");
      return;
    }

    const payload: VendorProductInput = {
      category: form.category,
      brand: form.brand.trim(),
      name: form.name.trim(),
      price,
      stock,
      specs: normalizeSpecs(form.category, form.specs),
      imageUrl: form.imageUrl,
      imageAlt: form.imageUrl ? form.imageAlt?.trim() || null : null,
    };

    setIsSaving(true);
    try {
      if (editingId !== null) {
        await vendorApi.updateProduct(editingId, payload);
        toast.success("Product updated.");
      } else {
        await vendorApi.createProduct(payload);
        toast.success("Product submitted for review.");
      }
      await queryClient.invalidateQueries({ queryKey: ["vendor", "products"] });
      resetForm();
    } catch (cause) {
      setFormError(cause instanceof Error ? cause.message : "Could not save this product.");
    } finally {
      setIsSaving(false);
    }
  }

  async function deleteProduct(id: number) {
    try {
      await vendorApi.removeProduct(id);
      toast.info("Product deleted.");
      if (editingId === id) resetForm();
      setConfirmDeleteId(null);
      await queryClient.invalidateQueries({ queryKey: ["vendor", "products"] });
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Could not delete the product.");
    }
  }

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-ink/10 bg-white p-5 sm:p-6">
        <h2 className="text-lg font-extrabold">{editingId !== null ? "Edit product" : "Add a product"}</h2>
        <p className="mt-1 text-sm text-ink/60">
          New products go live once our team reviews and publishes them.
        </p>

        <form onSubmit={saveProduct} className="mt-5 grid gap-6 md:grid-cols-[minmax(0,1fr)_16rem]">
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={fieldLabel} htmlFor="vendor-product-name">Product name</label>
                <input
                  id="vendor-product-name"
                  className={fieldInput}
                  required
                  maxLength={160}
                  value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                />
              </div>
              <div>
                <label className={fieldLabel} htmlFor="vendor-product-brand">Brand</label>
                <input
                  id="vendor-product-brand"
                  className={fieldInput}
                  required
                  maxLength={80}
                  value={form.brand}
                  onChange={(event) => setForm({ ...form, brand: event.target.value })}
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className={fieldLabel} htmlFor="vendor-product-category">Category</label>
                <select
                  id="vendor-product-category"
                  className={fieldInput}
                  value={form.category}
                  onChange={(event) => changeCategory(event.target.value as Category)}
                >
                  {CATEGORIES.map((category) => (
                    <option key={category.id} value={category.id}>{category.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={fieldLabel} htmlFor="vendor-product-price">Price (₦)</label>
                <input
                  id="vendor-product-price"
                  className={fieldInput}
                  type="number"
                  min={1}
                  step={1}
                  required
                  value={form.price}
                  onChange={(event) => setForm({ ...form, price: event.target.value })}
                />
              </div>
              <div>
                <label className={fieldLabel} htmlFor="vendor-product-stock">Stock</label>
                <input
                  id="vendor-product-stock"
                  className={fieldInput}
                  type="number"
                  min={0}
                  step={1}
                  required
                  value={form.stock}
                  onChange={(event) => setForm({ ...form, stock: event.target.value })}
                />
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink/50">Specifications</p>
              <div className="grid gap-4 sm:grid-cols-2">
                {Object.entries(SPEC_LABELS[form.category]).map(([key, label]) => (
                  <div key={key}>
                    <label className={fieldLabel} htmlFor={`vendor-product-spec-${key}`}>{label}</label>
                    <input
                      id={`vendor-product-spec-${key}`}
                      className={fieldInput}
                      maxLength={300}
                      value={form.specs[key] ?? ""}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          specs: { ...form.specs, [key]: event.target.value },
                        })
                      }
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink/50">Product image</p>
            {form.imageUrl ? (
              <div className="overflow-hidden rounded-xl border border-ink/10">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={form.imageUrl} alt={form.imageAlt ?? ""} className="aspect-square w-full object-cover" />
                <div className="p-3">
                  <label className={fieldLabel} htmlFor="vendor-product-image-alt">Alternative text</label>
                  <input
                    id="vendor-product-image-alt"
                    className={fieldInput}
                    required
                    maxLength={180}
                    value={form.imageAlt ?? ""}
                    onChange={(event) => setForm({ ...form, imageAlt: event.target.value })}
                  />
                  <button
                    type="button"
                    className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-red-700 hover:underline"
                    onClick={() => setForm({ ...form, imageUrl: null, imageAlt: null })}
                  >
                    <FiTrash2 /> Remove image
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid aspect-square place-items-center rounded-xl border border-dashed border-ink/20 bg-paper text-center text-xs text-ink/50">
                No image uploaded
              </div>
            )}
            <input
              ref={fileInput}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              className="hidden"
              onChange={uploadImage}
            />
            <button
              type="button"
              className={secondaryButton}
              disabled={isUploading}
              onClick={() => fileInput.current?.click()}
            >
              <FiUpload /> {isUploading ? "Uploading…" : "Upload image"}
            </button>
            <p className="text-xs text-ink/50">JPEG, PNG, WebP, or AVIF; up to 5 MB.</p>
          </div>

          <div className="md:col-span-2">
            {formError && (
              <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                {formError}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <button type="submit" className="btn" disabled={isSaving || isUploading}>
                {editingId !== null ? <FiEdit2 /> : <FiPlus />}
                {isSaving
                  ? "Saving…"
                  : editingId !== null
                    ? "Save changes"
                    : "Submit product"}
              </button>
              {editingId !== null && (
                <button type="button" className={secondaryButton} onClick={resetForm}>
                  Cancel
                </button>
              )}
            </div>
          </div>
        </form>
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold">Your products</h2>
          {products.length > 0 && (
            <span className="text-sm text-ink/50">{products.length} total</span>
          )}
        </div>

        {productsQuery.isLoading ? (
          <p role="status" className="py-10 text-center text-ink/60">Loading your products…</p>
        ) : productsQuery.error ? (
          <p role="alert" className="py-10 text-center text-red-700">
            Your products could not be loaded. Please try again shortly.
          </p>
        ) : products.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-ink/20 bg-white py-10 text-center text-sm text-ink/60">
            No products yet. Add your first product above.
          </p>
        ) : (
          <ul className="space-y-3">
            {products.map((product) => (
              <li key={product.id} className="flex flex-col gap-4 rounded-2xl border border-ink/10 bg-white p-4 sm:flex-row sm:items-center">
                {product.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={product.imageUrl} alt="" className="h-20 w-20 shrink-0 rounded-xl object-cover" />
                ) : (
                  <div className="grid h-20 w-20 shrink-0 place-items-center rounded-xl bg-paper text-xl font-extrabold text-ink/25">
                    {product.brand.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="break-words font-bold">{product.name}</p>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        product.active ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {product.active ? "Live on marketplace" : "Pending admin review"}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-ink/60">
                    {CATEGORIES.find((category) => category.id === product.category)?.label ?? product.category} · {product.brand} · {naira(product.price)} · {product.stock} in stock
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  {confirmDeleteId === product.id ? (
                    <>
                      <button
                        type="button"
                        className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
                        onClick={() => deleteProduct(product.id)}
                      >
                        <FiTrash2 /> Confirm delete
                      </button>
                      <button type="button" className={secondaryButton} onClick={() => setConfirmDeleteId(null)}>
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        className={secondaryButton}
                        onClick={() => editProduct(product)}
                      >
                        <FiEdit2 /> Edit
                      </button>
                      <button
                        type="button"
                        className={secondaryButton}
                        onClick={() => setConfirmDeleteId(product.id)}
                      >
                        <FiTrash2 /> Delete
                      </button>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
