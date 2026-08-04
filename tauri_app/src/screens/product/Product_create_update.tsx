import React, { useState, useEffect, FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "../../app/store";
import {
  createProduct,
  updateProduct,
  fetchAllProducts,
  clearProductStatus,
  deleteProduct,
} from "../../app/Slices/productSlice";
import { fetchCompanies } from "../../app/Slices/companySlice";
import { fetchBrands } from "../../app/Slices/brandSlice";
import { fetchAllCategories } from "../../app/Slices/categorySlice";
import { showToast } from "../../app/Slices/toastSlice";
import ConfirmDeleteModal from "../../components/ConfirmDeleteModal";
import {
  FaArrowLeft,
  FaCheck,
  FaRedo,
  FaBoxOpen,
  FaBarcode,
  FaDollarSign,
  FaLayerGroup,
  FaTag,
  FaBuilding,
  FaImage,
  FaTrash,
} from "react-icons/fa";
import { open } from '@tauri-apps/plugin-dialog';
import { readFile } from '@tauri-apps/plugin-fs';
import { invoke } from '@tauri-apps/api/core';

const Product_create_update: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const { id } = useParams();
  const isEdit = Boolean(id);

  const { products, statusMsg, error, loading } = useSelector(
    (state: RootState) => state.product
  );
  const { companies } = useSelector((state: RootState) => state.company);
  const { brands } = useSelector((state: RootState) => state.brand);
  const { categories } = useSelector((state: RootState) => state.category);

  // Form Inputs State
  const [name, setName] = useState<string>("");
  const [sku, setSku] = useState<string>("");
  const [barcode, setBarcode] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [costPrice, setCostPrice] = useState<number | "">("");
  const [sellingPrice, setSellingPrice] = useState<number | "">("");
  const [quantity, setQuantity] = useState<number | "">(0);
  const [minStockAlert, setMinStockAlert] = useState<number | "">("");
  const [unit, setUnit] = useState<string>("");
  const [imageUrl, setImageUrl] = useState<string>("");
  const [isActive, setIsActive] = useState<boolean>(true);

  // Foreign Keys
  const [brandId, setBrandId] = useState<number | null>(null);
  const [companyId, setCompanyId] = useState<number | null>(null);
  const [categoryId, setCategoryId] = useState<number | null>(null);

  const [touched, setTouched] = useState<boolean>(false);

  // Delete Confirmation Modal State
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [selectedImagePath, setSelectedImagePath] = useState<string | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageFileName, setImageFileName] = useState<string>("");
  const [uploadedImagePath, setUploadedImagePath] = useState<string>("");

  // Pre-fill form on Edit Mode
  useEffect(() => {
    dispatch(fetchCompanies());
    dispatch(fetchBrands(undefined));
    dispatch(fetchAllCategories());

    if (isEdit && id) {
      const existingProduct = products.find((p) => p.id === Number(id));
      if (existingProduct) {
        setName(existingProduct.name);
        setSku(existingProduct.sku || "");
        setBarcode(existingProduct.barcode || "");
        setDescription(existingProduct.description || "");
        setCostPrice(existingProduct.cost_price);
        setSellingPrice(existingProduct.selling_price);
        setQuantity(existingProduct.quantity);
        setMinStockAlert(existingProduct.min_stock_alert ?? "");
        setUnit(existingProduct.unit || "");
        setImageUrl(existingProduct.image_url || "");
        setIsActive(existingProduct.is_active);
        setBrandId(existingProduct.brand_id);
        setCompanyId(existingProduct.company_id);
        setCategoryId(existingProduct.category_id);
        setImageUrl(existingProduct.image_url || "");
        if (existingProduct.image_url) {
          setUploadedImagePath(existingProduct.image_url);
        }
      } else {
        dispatch(fetchAllProducts());
      }
    }
  }, [id, isEdit, products, dispatch]);

  const nameErr = touched && !name.trim();
  const priceErr = touched && (costPrice === "" || sellingPrice === "");

  const inputClass = (err?: boolean) =>
    `w-full px-3.5 py-2 text-xs text-gray-800 bg-gray-50/50 rounded-lg border transition-all duration-200 focus:bg-white outline-none ${err
      ? "border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-100"
      : "border-gray-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
    }`;

  const handleSave = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    setTouched(true);

    if (!name.trim() || costPrice === "" || sellingPrice === "") return;
    let imagePath = uploadedImagePath || imageUrl; // existing if edit

    if (selectedImagePath) {
      imagePath = await uploadProductImage(selectedImagePath, imageFileName);
    }
    const payload = {
      name: name.trim(),
      sku: sku.trim() || null,
      barcode: barcode.trim() || null,
      description: description.trim() || null,
      cost_price: Number(costPrice),
      selling_price: Number(sellingPrice),
      quantity: Number(quantity) || 0,
      min_stock_alert: minStockAlert !== "" ? Number(minStockAlert) : null,
      unit: unit.trim() || null,
      image_url: imagePath,
      is_active: isActive,
      brand_id: brandId,
      company_id: companyId,
      category_id: categoryId,
    };

    try {
      if (isEdit && id) {
        await dispatch(updateProduct({ id: Number(id), ...payload })).unwrap();
        dispatch(
          showToast({
            type: "success",
            message: "Product updated successfully!",
          })
        );
      } else {
        await dispatch(createProduct(payload)).unwrap();
        dispatch(
          showToast({
            type: "success",
            message: "Product created successfully!",
          })
        );
      }
      navigate("/products");
    } catch (error: any) {
      console.error("Failed to save product:", error);
      dispatch(
        showToast({
          type: "error",
          message: error?.message || "Failed to save product. Please try again.",
        })
      );
    }
  };

  const handleDelete = async () => {
    if (!id) return;
    setIsDeleting(true);
    try {
      await dispatch(deleteProduct(Number(id))).unwrap();
      dispatch(
        showToast({
          type: "success",
          message: "Product deleted successfully!",
        })
      );
      navigate("/products");
    } catch (error: any) {
      console.error("Failed to delete product:", error);
      dispatch(
        showToast({
          type: "error",
          message: error?.message || "Failed to delete product.",
        })
      );
    } finally {
      setIsDeleting(false);
      setShowDeleteModal(false);
    }
  };

  const handleReset = () => {
    setName("");
    setSku("");
    setBarcode("");
    setDescription("");
    setCostPrice("");
    setSellingPrice("");
    setQuantity(0);
    setMinStockAlert("");
    setUnit("");
    setImageUrl("");
    setIsActive(true);
    setBrandId(null);
    setCompanyId(null);
    setCategoryId(null);
    setTouched(false);
    dispatch(clearProductStatus());
  };
  const handleImagePick = async () => {
    try {
      const selected = await open({
        multiple: false,
        filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp', 'svg'] }],
      });
      if (selected) {
        const path = selected as string;
        setSelectedImagePath(path);
        const parts = path.split(/[\\/]/);
        const fileName = parts[parts.length - 1];
        setImageFileName(fileName);

        // Preview
        const data = await readFile(path);
        const blob = new Blob([data]);
        const reader = new FileReader();
        reader.onload = (e) => setImagePreview(e.target?.result as string);
        reader.readAsDataURL(blob);
      }
    } catch (err) {
      console.error("Error picking image:", err);
      dispatch(showToast({ type: "error", message: "Failed to pick image." }));
    }
  };
  const uploadProductImage = async (sourcePath: string, fileName: string): Promise<string> => {
    try {
      const savedPath = await invoke<string>("copy_product_image_command", {
        source_path: sourcePath,
        file_name: fileName,
      });
      return savedPath;
    } catch (err) {
      console.error("Image upload failed:", err);
      throw err;
    }
  };
  return (
    <div className="w-full space-y-5 pb-12">
      {/* TOP HEADER BAR */}
      <div className="bg-white rounded-xl px-4 py-2.5 shadow-xs border border-gray-100 flex items-center justify-between gap-3 w-full">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate("/products")}
            className="p-1.5 rounded-lg border border-gray-200 text-gray-600 hover:text-gray-900 hover:bg-gray-50 transition-all cursor-pointer"
            title="Back to Products"
          >
            <FaArrowLeft className="text-xs" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-gray-900 tracking-tight leading-tight">
              {isEdit ? "Edit Product" : "Create New Product"}
            </h1>
            <p className="text-xs text-gray-400">
              {isEdit
                ? `Updating product record for ID: #${id}`
                : "Add a new item to inventory with pricing and relation mapping."}
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Delete Button (Only in Edit Mode) */}
          {isEdit && (
            <button
              type="button"
              onClick={() => setShowDeleteModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 text-xs font-semibold shadow-xs transition-all active:scale-95 cursor-pointer"
            >
              <FaTrash className="text-[10px]" /> Delete Product
            </button>
          )}

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 text-xs font-semibold shadow-xs transition-all active:scale-95 cursor-pointer"
          >
            <FaRedo className="text-[10px]" /> Reset
          </button>
          <button
            type="button"
            onClick={() => handleSave()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold shadow-xs transition-all active:scale-95 cursor-pointer disabled:opacity-50"
          >
            <FaCheck className="text-[10px]" />
            {isEdit ? "Update Product" : "Save Product"}
          </button>
        </div>
      </div>

      {/* MAIN FORM CARD */}
      <form
        onSubmit={handleSave}
        className="w-full bg-white rounded-xl border border-gray-100 shadow-xs overflow-hidden"
      >
        <div className="p-5 sm:p-6 space-y-6">
          {/* SECTION 1: BASIC INFORMATION */}
          <div className="space-y-4">
            <div className="border-b border-gray-100 pb-2">
              <h2 className="text-sm font-semibold text-gray-900">
                General Product Information
              </h2>
              <p className="text-xs text-gray-400">
                Specify product name, identification codes, and units.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Product Name */}
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                  <span className="flex items-center gap-1.5">
                    <FaBoxOpen className="text-gray-400" /> Product Name{" "}
                    <span className="text-red-500">*</span>
                  </span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onBlur={() => setTouched(true)}
                  className={inputClass(nameErr)}
                  placeholder="e.g. Wireless Ergonomic Mouse"
                />
                {nameErr && (
                  <p className="mt-1 text-xs text-red-500 font-medium">
                    Product name is required.
                  </p>
                )}
              </div>

              {/* Unit */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                  Unit
                </label>
                <input
                  type="text"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className={inputClass()}
                  placeholder="e.g. pcs, kg, box"
                />
              </div>

              {/* SKU */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                  <span className="flex items-center gap-1.5">
                    <FaBarcode className="text-gray-400" /> SKU Code
                  </span>
                </label>
                <input
                  type="text"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  className={inputClass()}
                  placeholder="e.g. PRD-9001"
                />
              </div>

              {/* Barcode */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                  Barcode Number
                </label>
                <input
                  type="text"
                  value={barcode}
                  onChange={(e) => setBarcode(e.target.value)}
                  className={inputClass()}
                  placeholder="e.g. 890123456789"
                />
              </div>

              {/* Image URL */}
              {/* Image Upload */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                  <span className="flex items-center gap-1.5">
                    <FaImage className="text-gray-400" /> Product Image
                  </span>
                </label>
                <div className="flex items-center gap-4 flex-wrap">
                  <button
                    type="button"
                    onClick={handleImagePick}
                    className="px-4 py-2 text-xs font-medium text-orange-600 bg-orange-50 rounded-lg border border-orange-200 hover:bg-orange-100 transition-all"
                  >
                    Choose Image
                  </button>
                  {imagePreview && (
                    <img src={imagePreview} alt="Preview" className="w-12 h-12 rounded object-cover border" />
                  )}
                  {uploadedImagePath && !imagePreview && (
                    <span className="text-xs text-gray-500 truncate max-w-[200px]">
                      ✅ {uploadedImagePath.split('/').pop()}
                    </span>
                  )}
                  {(selectedImagePath || uploadedImagePath) && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedImagePath(null);
                        setImagePreview(null);
                        setImageFileName("");
                        setUploadedImagePath("");
                      }}
                      className="text-xs text-red-500 hover:text-red-700"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                Description
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className={`${inputClass()} resize-none`}
                placeholder="Product summary and specs..."
              />
            </div>
          </div>

          {/* SECTION 2: PRICING & STOCK */}
          <div className="space-y-4">
            <div className="border-b border-gray-100 pb-2">
              <h2 className="text-sm font-semibold text-gray-900">
                Pricing & Stock Management
              </h2>
              <p className="text-xs text-gray-400">
                Configure purchasing cost, retail price, current stock, and alert thresholds.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Cost Price */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                  <span className="flex items-center gap-1.5">
                    <FaDollarSign className="text-gray-400" /> Cost Price{" "}
                    <span className="text-red-500">*</span>
                  </span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={costPrice}
                  onChange={(e) =>
                    setCostPrice(e.target.value === "" ? "" : Number(e.target.value))
                  }
                  className={inputClass(priceErr && costPrice === "")}
                  placeholder="0.00"
                />
              </div>

              {/* Selling Price */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                  <span className="flex items-center gap-1.5">
                    <FaDollarSign className="text-gray-400" /> Selling Price{" "}
                    <span className="text-red-500">*</span>
                  </span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={sellingPrice}
                  onChange={(e) =>
                    setSellingPrice(e.target.value === "" ? "" : Number(e.target.value))
                  }
                  className={inputClass(priceErr && sellingPrice === "")}
                  placeholder="0.00"
                />
              </div>

              {/* Quantity */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                  Current Stock
                </label>
                <input
                  type="number"
                  value={quantity}
                  onChange={(e) =>
                    setQuantity(e.target.value === "" ? "" : Number(e.target.value))
                  }
                  className={inputClass()}
                  placeholder="0"
                />
              </div>

              {/* Min Stock Alert */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                  Min Stock Alert
                </label>
                <input
                  type="number"
                  value={minStockAlert}
                  onChange={(e) =>
                    setMinStockAlert(
                      e.target.value === "" ? "" : Number(e.target.value)
                    )
                  }
                  className={inputClass()}
                  placeholder="e.g. 5"
                />
              </div>
            </div>
          </div>

          {/* SECTION 3: MAPPINGS & RELATIONS */}
          <div className="space-y-4">
            <div className="border-b border-gray-100 pb-2">
              <h2 className="text-sm font-semibold text-gray-900">
                Entity Associations & Status
              </h2>
              <p className="text-xs text-gray-400">
                Map product to Category, Brand, and Company models.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Brand Dropdown */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                  <span className="flex items-center gap-1.5">
                    <FaTag className="text-gray-400" /> Brand
                  </span>
                </label>
                <select
                  value={brandId ?? ""}
                  onChange={(e) =>
                    setBrandId(e.target.value ? Number(e.target.value) : null)
                  }
                  className={inputClass()}
                >
                  <option value="">Select Brand...</option>
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Category Dropdown */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                  <span className="flex items-center gap-1.5">
                    <FaLayerGroup className="text-gray-400" /> Category
                  </span>
                </label>
                <select
                  value={categoryId ?? ""}
                  onChange={(e) =>
                    setCategoryId(e.target.value ? Number(e.target.value) : null)
                  }
                  className={inputClass()}
                >
                  <option value="">Select Category...</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Company Dropdown */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                  <span className="flex items-center gap-1.5">
                    <FaBuilding className="text-gray-400" /> Company
                  </span>
                </label>
                <select
                  value={companyId ?? ""}
                  onChange={(e) =>
                    setCompanyId(e.target.value ? Number(e.target.value) : null)
                  }
                  className={inputClass()}
                >
                  <option value="">Select Company...</option>
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Active Toggle */}
            <div className="flex items-center gap-3 pt-1">
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-orange-600"></div>
              </label>
              <span className="text-xs font-semibold text-gray-700">
                Product is active and available for sales
              </span>
            </div>
          </div>
        </div>
      </form>

      {/* DELETE CONFIRMATION MODAL */}
      <ConfirmDeleteModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleDelete}
        title="Delete Product"
        itemName={name}
        message={`Are you sure you want to delete the product "${name}"? This action cannot be undone and may affect inventory records.`}
        isDeleting={isDeleting}
      />
    </div>
  );
};

export default Product_create_update;