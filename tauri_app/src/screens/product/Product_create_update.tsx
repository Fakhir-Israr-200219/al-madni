import React, { useState, useEffect, FormEvent, useRef } from "react";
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
import SearchableSelect from "../../components/SearchableSelect";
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
import { invoke, convertFileSrc } from '@tauri-apps/api/core';

const Product_create_update: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const { id } = useParams();
  const isEdit = Boolean(id);

  const { products, loading } = useSelector(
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
  const [brandId, setBrandId] = useState<number | "">("");
  const [companyId, setCompanyId] = useState<number | "">("");
  const [categoryId, setCategoryId] = useState<number | "">("");

  const [touched, setTouched] = useState<boolean>(false);

  // Delete Confirmation Modal State
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [selectedImagePath, setSelectedImagePath] = useState<string | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageFileName, setImageFileName] = useState<string>("");
  const [uploadedImagePath, setUploadedImagePath] = useState<string>("");

  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      // Initial mount par sirf fetch karo, brand reset mat karo
      if (companyId !== "") {
        dispatch(fetchBrands({ company_id: Number(companyId) }));
      }
      return;
    }

    if (companyId !== "") {
      dispatch(fetchBrands({ company_id: Number(companyId) }));
    } else {
      dispatch(fetchBrands(undefined));
    }
    setBrandId(""); // ✅ sirf manual company change par reset
  }, [companyId, dispatch]);


  // Pre-fill form on Edit Mode
  useEffect(() => {
    dispatch(fetchCompanies());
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
        setBrandId(existingProduct.brand_id ?? "");
        setCompanyId(existingProduct.company_id ?? "");
        setCategoryId(existingProduct.category_id ?? "");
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

  // ✅ Theme Input Class
  const inputClass = (err?: boolean) =>
    `w-full px-3.5 py-2 text-xs text-text-main bg-input-bg rounded-lg border transition-all duration-200 outline-none placeholder:text-text-muted ${err
      ? "border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-100"
      : "border-border-col focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
    }`;

  const handleSave = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    setTouched(true);

    if (!name.trim() || costPrice === "" || sellingPrice === "") return;

    // ✅ Loading state (taake double click na ho)
    // Agar aapke paas isSubmitting state nahi hai, toh aap loading state use kar sakte hain
    if (loading) return;

    try {
      let imagePath = uploadedImagePath || imageUrl;

      // ✅ Sirf ek baar upload karein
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
        brand_id: brandId !== "" ? Number(brandId) : null,
        company_id: companyId !== "" ? Number(companyId) : null,
        category_id: categoryId !== "" ? Number(categoryId) : null,
      };

      if (isEdit && id) {
        // ✅ Update Case
        await dispatch(updateProduct({ id: Number(id), ...payload })).unwrap();
        dispatch(
          showToast({
            type: "success",
            message: "Product updated successfully!",
          })
        );
        // Page par hi rahega, navigate nahi karega

      } else {
        // ✅ Create Case
        const response = await dispatch(createProduct(payload)).unwrap();
        dispatch(
          showToast({
            type: "success",
            message: "Product created successfully!",
          })
        );

        // ✅ Naya ID milne par edit page par le jayein
        if (response && response.id) {
          // Redux list update karein taake naya product wahan aa jaye
          await dispatch(fetchAllProducts());
          navigate(`/products/edit/${response.id}`, { replace: true });
        }
      }

      // navigate("/products"); // ❌ Yeh line hata di hai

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
    setBrandId("");
    setCompanyId("");
    setCategoryId("");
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
        sourcePath: sourcePath,
        fileName: fileName,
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
      <div className="bg-card-bg rounded-xl px-4 py-2.5 shadow-xs border border-border-col flex items-center justify-between gap-3 w-full">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate("/products")}
            className="p-1.5 rounded-lg border border-border-col text-text-muted hover:text-text-main hover:bg-gray-200 dark:hover:bg-slate-700 transition-all cursor-pointer"
            title="Back to Products"
          >
            <FaArrowLeft className="text-xs" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-text-main tracking-tight leading-tight">
              {isEdit ? "Edit Product" : "Create New Product"}
            </h1>
            <p className="text-xs text-text-muted">
              {isEdit
                ? `Updating product record for ID: #${id}`
                : "Add a new item to inventory with pricing and relation mapping."}
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 shrink-0">
          {isEdit && (
            <button
              type="button"
              onClick={() => setShowDeleteModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 text-xs font-semibold shadow-xs transition-all active:scale-95 cursor-pointer dark:bg-red-900/20 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-900/40"
            >
              <FaTrash className="text-[10px]" /> Delete Product
            </button>
          )}

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border-col text-text-main hover:bg-gray-200 dark:hover:bg-slate-700 text-xs font-semibold shadow-xs transition-all active:scale-95 cursor-pointer"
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
        className="w-full bg-card-bg rounded-xl border border-border-col shadow-xs"
      >
        <div className="p-5 sm:p-6 space-y-6">
          {/* SECTION 1: BASIC INFORMATION */}
          <div className="space-y-4">
            <div className="border-b border-border-col pb-2">
              <h2 className="text-sm font-semibold text-text-main">
                General Product Information
              </h2>
              <p className="text-xs text-text-muted">
                Specify product name, identification codes, and units.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Product Name */}
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-1.5">
                  <span className="flex items-center gap-1.5">
                    <FaBoxOpen className="text-text-muted" /> Product Name{" "}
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
                <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-1.5">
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
                <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-1.5">
                  <span className="flex items-center gap-1.5">
                    <FaBarcode className="text-text-muted" /> SKU Code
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
                <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-1.5">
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

              {/* Image Upload */}
              {/* Image Upload */}
              <div>
                <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-1.5">
                  <span className="flex items-center gap-1.5">
                    <FaImage className="text-text-muted" /> Product Image
                  </span>
                </label>
                <div className="flex items-center gap-4 flex-wrap">
                  <button
                    type="button"
                    onClick={handleImagePick}
                    className="px-4 py-2 text-xs font-medium text-orange-600 bg-orange-50 rounded-lg border border-orange-200 hover:bg-orange-100 transition-all dark:bg-orange-900/20 dark:border-orange-900/50 dark:text-orange-400"
                  >
                    Choose Image
                  </button>

                  {/* ✅ Fix yahan hai: Preview Logic */}
                  {(imagePreview || uploadedImagePath) && (
                    <img
                      src={
                        imagePreview
                          ? imagePreview
                          : uploadedImagePath
                            ? convertFileSrc(uploadedImagePath)
                            : ""
                      }
                      alt="Preview"
                      className="w-12 h-12 rounded object-cover border border-border-col"
                    />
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
                      className="text-xs text-red-500 hover:text-red-700 cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-1.5">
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
            <div className="border-b border-border-col pb-2">
              <h2 className="text-sm font-semibold text-text-main">
                Pricing & Stock Management
              </h2>
              <p className="text-xs text-text-muted">
                Configure purchasing cost, retail price, current stock, and alert thresholds.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Cost Price */}
              <div>
                <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-1.5">
                  <span className="flex items-center gap-1.5">
                    <FaDollarSign className="text-text-muted" /> Cost Price{" "}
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
                <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-1.5">
                  <span className="flex items-center gap-1.5">
                    <FaDollarSign className="text-text-muted" /> Selling Price{" "}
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
                <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-1.5">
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
                <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-1.5">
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
            <div className="border-b border-border-col pb-2">
              <h2 className="text-sm font-semibold text-text-main">
                Entity Associations & Status
              </h2>
              <p className="text-xs text-text-muted">
                Map product to Category, Brand, and Company models.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Brand SearchableSelect */}
              <SearchableSelect
                label="Brand"
                options={
                  companyId === ""
                    ? []
                    : brands.map((b) => ({ id: b.id, name: b.name }))
                }
                value={brandId}
                onChange={setBrandId}
                placeholder={
                  companyId === "" ? "-- Select Company First --" : "-- Select Brand --"
                }
                required={false}
                parentName={companyId === "" ? undefined : "brand"}   // ✅ company empty → message nahi
                icon={<FaTag className="text-text-muted text-[10px]" />}
              />

              {/* Category SearchableSelect */}
              <SearchableSelect
                label="Category"
                options={categories.map((c) => ({ id: c.id, name: c.name }))}
                value={categoryId}
                onChange={setCategoryId}
                placeholder="-- Select Category --"
                required={false}
                icon={<FaLayerGroup className="text-text-muted text-[10px]" />}
              />

              {/* Company SearchableSelect */}
              <SearchableSelect
                label="Company"
                options={companies.map((c) => ({ id: c.id, name: c.name }))}
                value={companyId}
                onChange={setCompanyId}
                placeholder="-- Select Company --"
                required={false}
                parentName="company"
                icon={<FaBuilding className="text-text-muted text-[10px]" />}
              />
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
                <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-orange-600 dark:peer-checked:bg-orange-500"></div>
              </label>
              <span className="text-xs font-semibold text-text-main">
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