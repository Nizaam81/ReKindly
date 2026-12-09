import { memo, useCallback, useMemo, useState } from "react";
import { Plus, Power, SquarePen, Tags, Trash2 } from "lucide-react";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import Modal from "./Modal.jsx";
import Pagination from "./Pagination.jsx";
import * as reuseService from "../services/reuseService.js";

const CATEGORY_PAGE_SIZE = 4;

const itemTypesValidator = (value) => {
  const itemTypes = value.split(",").map((itemType) => itemType.trim()).filter(Boolean);
  if (itemTypes.length === 0) {
    return "Add at least one comma-separated item type.";
  }
  if (itemTypes.length > 50) {
    return "A category can have at most 50 item types.";
  }
  if (new Set(itemTypes.map((itemType) => itemType.toLowerCase())).size !== itemTypes.length) {
    return "Item types must be unique.";
  }
  if (itemTypes.some((itemType) => itemType.length > 100)) {
    return "Each item type must be at most 100 characters.";
  }
  return true;
};

const CategoryCard = memo(function CategoryCard({
  category,
  isWorking,
  onDelete,
  onEdit,
  onToggle,
}) {
  return (
    <article className="category-card">
      <div className="category-card__heading">
        <span className="category-card__icon"><Tags size={17} /></span>
        <div>
          <strong>{category.name}</strong>
          <span>{category.slug}</span>
        </div>
        <span className={`status-pill status-pill--${category.isActive ? "verified" : "rejected"}`}>
          {category.isActive ? "Active" : "Inactive"}
        </span>
      </div>
      <div className="category-card__types">
        {category.itemTypes.map((itemType) => <span key={itemType}>{itemType}</span>)}
      </div>
      <div className="category-card__actions">
        <button
          className="icon-button category-card__edit"
          type="button"
          aria-label={`Edit ${category.name}`}
          title="Edit category"
          onClick={() => onEdit(category)}
          disabled={isWorking}
        >
          <SquarePen size={16} />
        </button>
        <button
          className="button button--small button--quiet"
          onClick={() => onToggle(category)}
          disabled={isWorking}
        >
          <Power size={14} /> {isWorking ? "Saving…" : category.isActive ? "Deactivate" : "Activate"}
        </button>
        <button
          className="icon-button category-card__delete"
          type="button"
          aria-label={`Delete ${category.name}`}
          title="Delete category"
          onClick={() => onDelete(category)}
          disabled={isWorking}
        >
          <Trash2 size={15} />
        </button>
      </div>
    </article>
  );
});

export default function CategoryManager({ categories, onSaved, onDeleted }) {
  const [isOpen, setIsOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [workingId, setWorkingId] = useState("");
  const [page, setPage] = useState(1);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm();

  const sortedCategories = useMemo(
    () => [...categories].sort((first, second) => first.name.localeCompare(second.name)),
    [categories],
  );
  const pageCount = Math.ceil(sortedCategories.length / CATEGORY_PAGE_SIZE);
  const currentPage = Math.min(page, Math.max(pageCount, 1));
  const visibleCategories = useMemo(
    () => sortedCategories.slice(
      (currentPage - 1) * CATEGORY_PAGE_SIZE,
      currentPage * CATEGORY_PAGE_SIZE,
    ),
    [currentPage, sortedCategories],
  );
  const closeForm = useCallback(() => {
    setIsOpen(false);
    setEditingCategory(null);
  }, []);
  const openCreateForm = useCallback(() => {
    setEditingCategory(null);
    reset({ name: "", slug: "", itemTypes: "" });
    setIsOpen(true);
  }, [reset]);
  const openEditForm = useCallback((category) => {
    setEditingCategory(category);
    reset({
      name: category.name,
      itemTypes: category.itemTypes.join(", "),
    });
    setIsOpen(true);
  }, [reset]);

  const saveCategory = async (values) => {
    const itemTypes = [...new Set(
      values.itemTypes.split(",").map((itemType) => itemType.trim()).filter(Boolean),
    )];
    const details = { name: values.name.trim(), itemTypes };
    try {
      const category = editingCategory
        ? await reuseService.updateCategory(editingCategory._id, details)
        : await reuseService.createCategory({
          ...details,
          slug: values.slug.trim().toLowerCase(),
        });
      onSaved(category);
      toast.success(editingCategory ? "Category updated." : "Category created.");
      closeForm();
    } catch (error) {
      toast.error(error.message || "Could not save this category.");
    }
  };

  const toggleCategory = async (category) => {
    setWorkingId(category._id);
    try {
      const updatedCategory = await reuseService.updateCategory(category._id, {
        isActive: !category.isActive,
      });
      onSaved(updatedCategory);
      toast.success(`${category.name} ${updatedCategory.isActive ? "activated" : "deactivated"}.`);
    } catch (error) {
      toast.error(error.message || "Could not update this category.");
    } finally {
      setWorkingId("");
    }
  };

  const deleteCategory = async () => {
    if (!deleteTarget) return;

    setWorkingId(deleteTarget._id);
    try {
      await reuseService.deleteCategory(deleteTarget._id);
      onDeleted(deleteTarget._id);
      toast.success(`${deleteTarget.name} deleted.`);
      setDeleteTarget(null);
    } catch (error) {
      toast.error(error.message || "Could not delete this category.");
    } finally {
      setWorkingId("");
    }
  };

  return (
    <section className="panel admin-section category-manager" id="admin-categories">
      <div className="panel-heading">
        <div><span className="eyebrow">Donation setup</span><h2>Categories &amp; item types</h2></div>
        <button className="button button--small button--primary" onClick={openCreateForm}>
          <Plus size={15} /> Add category
        </button>
      </div>
      {sortedCategories.length === 0 ? (
        <div className="empty-state">
          <span className="empty-state__icon"><Tags size={22} /></span>
          <h3>No categories yet.</h3>
          <p>Add a category and item types so donors can describe what they are sharing.</p>
        </div>
      ) : (
        <div className="category-manager__list">
          {visibleCategories.map((category) => (
            <CategoryCard
              key={category._id}
              category={category}
              isWorking={workingId === category._id}
              onDelete={setDeleteTarget}
              onEdit={openEditForm}
              onToggle={toggleCategory}
            />
          ))}
        </div>
      )}
      <Pagination
        currentPage={currentPage}
        pageCount={pageCount}
        pageSize={CATEGORY_PAGE_SIZE}
        total={sortedCategories.length}
        label="Categories"
        onPageChange={setPage}
      />
      {deleteTarget && (
        <Modal
          title="Delete category?"
          description={`Delete ${deleteTarget.name}? Categories used by existing donations cannot be deleted.`}
          onClose={() => {
            if (workingId !== deleteTarget._id) setDeleteTarget(null);
          }}
        >
          <div className="modal-actions">
            <button
              className="button button--quiet"
              type="button"
              onClick={() => setDeleteTarget(null)}
              disabled={workingId === deleteTarget._id}
            >
              Cancel
            </button>
            <button
              className="button button--primary"
              type="button"
              onClick={deleteCategory}
              disabled={workingId === deleteTarget._id}
            >
              {workingId === deleteTarget._id ? "Deleting…" : "Delete category"}
            </button>
          </div>
        </Modal>
      )}
      {isOpen && (
        <Modal
          title={editingCategory ? "Edit category" : "Add a category"}
          description="Keep donation options current. Inactive categories remain on past donation records."
          onClose={closeForm}
        >
          <form className="stacked-form" onSubmit={handleSubmit(saveCategory)} noValidate>
            <label className="form-field">
              <span>Category name</span>
              <input maxLength="100" {...register("name", { required: "Add a category name." })} />
              {errors.name && <span className="field-error">{errors.name.message}</span>}
            </label>
            {!editingCategory && (
              <label className="form-field">
                <span>Category key</span>
                <input
                  placeholder="home-goods"
                  autoCapitalize="none"
                  {...register("slug", {
                    required: "Add a category key.",
                    pattern: {
                      value: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
                      message: "Use lowercase letters, numbers, and hyphens only.",
                    },
                  })}
                />
                {errors.slug && <span className="field-error">{errors.slug.message}</span>}
                <small>Permanent key used by donation records.</small>
              </label>
            )}
            <label className="form-field">
              <span>Item types <small>Separate with commas</small></span>
              <textarea
                rows="3"
                maxLength="5000"
                placeholder="Books, Bedding, Small furniture"
                {...register("itemTypes", { validate: itemTypesValidator })}
              />
              {errors.itemTypes && <span className="field-error">{errors.itemTypes.message}</span>}
            </label>
            <div className="modal-actions">
              <button className="button button--quiet" type="button" onClick={closeForm}>Cancel</button>
              <button className="button button--primary" disabled={isSubmitting}>
                {isSubmitting ? "Saving…" : editingCategory ? "Save changes" : "Create category"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </section>
  );
}
