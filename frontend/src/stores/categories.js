import { defineStore } from 'pinia'
import axiosIns from '@/plugins/axios'
import { toast } from '@/plugins/toast'
import { LS_KEYS } from '@/constants'

const loadCachedCategories = () => {
	try {
		return JSON.parse(localStorage.getItem(LS_KEYS.CATEGORIES)) || []
	} catch {
		return []
	}
}

/** Reorder requests in progress (not state: nothing renders from it) */
const reorder = { saving: false, next: null, saved: null }

export const useCategoriesStore = defineStore('categories', {
	state: () => ({
		categories: loadCachedCategories(),
		error: null,
		loading: false,
	}),

	actions: {
		persist() {
			localStorage.setItem(LS_KEYS.CATEGORIES, JSON.stringify(this.categories))
		},

		/**
		 * Fetch all user categories
		 */
		async fetchCategories() {
			this.error = null
			this.loading = true
			try {
				const response = await axiosIns.get('/categories')
				this.categories = response.data
				this.persist()
			} catch (err) {
				console.error(err)
				this.error = err.response?.data?.message || 'Failed to fetch categories'
			} finally {
				this.loading = false
			}
		},

		/**
		 * Create a new category
		 * @param {Object} categoryData - { name: string, emoji: string }
		 */
		async addCategory(categoryData) {
			this.error = null
			try {
				const response = await axiosIns.post('/category', categoryData)
				this.categories.push(response.data)
				this.persist()
				toast.success('Category added successfully')
				return response.data
			} catch (err) {
				console.error(err)
				this.error = err.response?.data?.message || 'Failed to add category'
				toast.error(this.error)
				throw err
			}
		},

		/**
		 * Update an existing category
		 * @param {string} id
		 * @param {Object} categoryData - { name: string, emoji: string }
		 */
		async updateCategory(id, categoryData) {
			this.error = null
			try {
				const response = await axiosIns.patch(`/category/${id}`, categoryData)
				const updatedCategory = response.data
				const index = this.categories.findIndex((c) => c._id === id)
				if (index !== -1) {
					this.categories[index] = updatedCategory
				}
				this.persist()
				toast.success('Category updated successfully')
				return updatedCategory
			} catch (err) {
				console.error(err)
				this.error = err.response?.data?.message || 'Failed to update category'
				toast.error(this.error)
				throw err
			}
		},

		/**
		 * Save a new order. Updates the list at once; requests go one at a time, so quick moves
		 * can't reach the server out of order. If saving fails, the last saved order comes back.
		 * @param {string[]} ids - every category id, in the new order
		 */
		async reorderCategories(ids) {
			if (!reorder.saving) reorder.saved = this.categories
			const byId = new Map(this.categories.map((c) => [c._id, c]))
			this.categories = ids.map((id, sort) => ({ ...byId.get(id), sort }))
			this.persist()

			if (reorder.saving) {
				reorder.next = ids
				return
			}
			reorder.saving = true
			let toSave = ids
			try {
				while (toSave) {
					reorder.next = null
					const response = await axiosIns.put('/categories/order', { ids: toSave })
					reorder.saved = response.data
					toSave = reorder.next
				}
			} catch (err) {
				console.error(err)
				reorder.next = null
				if (reorder.saved) this.categories = reorder.saved
				this.persist()
				toast.error(err.response?.data?.message || 'Failed to save the order')
			} finally {
				reorder.saving = false
			}
		},

		/**
		 * Delete a category
		 * @param {string} id
		 */
		async deleteCategory(id) {
			this.error = null
			try {
				await axiosIns.delete(`/category/${id}`)
				this.categories = this.categories.filter((c) => c._id !== id)
				this.persist()
				toast.success('Category deleted successfully')
			} catch (err) {
				console.error(err)
				this.error = err.response?.data?.message || 'Failed to delete category'
				toast.error(this.error)
				throw err
			}
		},
	},
})
