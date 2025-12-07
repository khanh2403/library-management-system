<template>
  <div class="books-management">
    <div class="container">
      <div class="page-header">
        <h1>Quản Lý Sách</h1>
        <button @click="showAddModal = true" class="btn btn-success">
          Thêm Sách Mới
        </button>
      </div>

      <div class="search-section">
        <input
          type="text"
          v-model="searchQuery"
          @input="handleSearch"
          placeholder="Tìm kiếm sách..."
          class="form-control"
        />
      </div>

      <div v-if="loading" class="loading">Loading books...</div>

      <div v-else-if="books.length > 0" class="table-responsive">
        <table class="table">
          <thead>
            <tr>
              <th>Hình Ảnh</th>
              <th>Mã Sách</th>
              <th>Tên Sách</th>
              <th>Tác Giả</th>
              <th>Thể Loại</th>
              <th>Số Lượng</th>
              <th>Trạng Thái</th>
              <th>Hành Động</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="book in books" :key="book._id">
              <td>
                <img 
                  v-if="book.HinhAnh" 
                  :src="getImageUrl(book.HinhAnh)" 
                  :alt="book.TenSach"
                  class="book-thumbnail"
                />
                <div v-else class="no-image">📚</div>
              </td>
              <td>{{ book.MaSach }}</td>
              <td>{{ book.TenSach }}</td>
              <td>{{ book.TacGia }}</td>
              <td>{{ book.TheLoai }}</td>
              <td>{{ book.SoQuyenHienTai }}/{{ book.SoQuyen }}</td>
              <td>
                <span :class="['badge', book.isActive ? 'badge-success' : 'badge-danger']">
                  {{ book.isActive ? 'Hoạt động' : 'Ngừng' }}
                </span>
              </td>
              <td>
                <button @click="editBook(book)" class="btn btn-warning btn-small">Sửa</button>
                <button @click="deleteBook(book._id)" class="btn btn-danger btn-small">Xóa</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Book Modal -->
      <div v-if="showAddModal || showEditModal" class="modal-overlay" @click="closeModal">
        <div class="modal" @click.stop>
          <h2>{{ showEditModal ? 'Sửa Sách' : 'Thêm Sách Mới' }}</h2>
          <form @submit.prevent="saveBook">
            <div class="form-group">
              <label>Mã Sách:</label>
              <input v-model="bookForm.MaSach" :disabled="showEditModal" class="form-control" required />
            </div>
            <div class="form-group">
              <label>Tên Sách:</label>
              <input v-model="bookForm.TenSach" class="form-control" required />
            </div>
            <div class="form-group">
              <label>Tác Giả:</label>
              <input v-model="bookForm.TacGia" class="form-control" required />
            </div>
            <div class="form-group">
              <label>Thể Loại:</label>
              <input v-model="bookForm.TheLoai" class="form-control" required />
            </div>
            <div class="form-group">
              <label>Số Quyển:</label>
              <input v-model="bookForm.SoQuyen" type="number" class="form-control" required />
            </div>
            <div class="form-group">
              <label>Năm Xuất Bản:</label>
              <input v-model="bookForm.NamXuatBan" type="number" class="form-control" required />
            </div>
            <div class="form-group">
              <label>Nhà Xuất Bản:</label>
              <select v-model="bookForm.MaNXB" class="form-control" required>
                <option value="">Chọn nhà xuất bản</option>
                <option v-for="pub in publishers" :key="pub._id" :value="pub._id">
                  {{ pub.TenNXB }}
                </option>
              </select>
            </div>
            <div class="form-group">
              <label>Hình Ảnh Bìa Sách:</label>
              <input 
                type="file" 
                @change="handleFileChange" 
                accept="image/*"
                class="form-control"
              />
              <div v-if="imagePreview" class="image-preview">
                <img :src="imagePreview" alt="Preview" />
              </div>
              <div v-else-if="bookForm.existingImage" class="image-preview">
                <img :src="getImageUrl(bookForm.existingImage)" alt="Current image" />
                <small>Hình ảnh hiện tại</small>
              </div>
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary" :disabled="saving">
                {{ saving ? 'Đang lưu...' : 'Lưu' }}
              </button>
              <button type="button" @click="closeModal" class="btn btn-secondary">Hủy</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, onMounted } from 'vue'
import axios from 'axios'

export default {
  name: 'Books',
  setup() {
    const books = ref([])
    const publishers = ref([])
    const loading = ref(false)
    const saving = ref(false)
    const searchQuery = ref('')
    const showAddModal = ref(false)
    const showEditModal = ref(false)
    const editingBook = ref(null)
    const selectedFile = ref(null)
    const imagePreview = ref(null)
    const bookForm = ref({
      MaSach: '',
      TenSach: '',
      TacGia: '',
      TheLoai: '',
      SoQuyen: '',
      NamXuatBan: new Date().getFullYear(),
      MaNXB: '',
      existingImage: null
    })

    const loadBooks = async () => {
      loading.value = true
      try {
        const response = await axios.get('/books/admin/all', {
          params: { search: searchQuery.value }
        })
        books.value = response.data.books
      } catch (error) {
        console.error('Load books error:', error)
      } finally {
        loading.value = false
      }
    }

    const loadPublishers = async () => {
      try {
        const response = await axios.get('/publishers')
        publishers.value = response.data.publishers
      } catch (error) {
        console.error('Load publishers error:', error)
      }
    }

    const handleSearch = () => {
      clearTimeout(window.searchTimeout)
      window.searchTimeout = setTimeout(loadBooks, 500)
    }

    const handleFileChange = (event) => {
      const file = event.target.files[0]
      if (file) {
        selectedFile.value = file
        // Create preview
        const reader = new FileReader()
        reader.onload = (e) => {
          imagePreview.value = e.target.result
        }
        reader.readAsDataURL(file)
      }
    }

    const getImageUrl = (filename) => {
      if (!filename) return ''
      return `http://localhost:3000/api/uploads/${encodeURIComponent(filename)}`
    }

    const editBook = (book) => {
      editingBook.value = book
      selectedFile.value = null
      imagePreview.value = null
      bookForm.value = {
        MaSach: book.MaSach,
        TenSach: book.TenSach,
        TacGia: book.TacGia,
        TheLoai: book.TheLoai,
        SoQuyen: book.SoQuyen,
        NamXuatBan: book.NamXuatBan,
        MaNXB: book.MaNXB._id,
        existingImage: book.HinhAnh
      }
      showEditModal.value = true
    }

    const saveBook = async () => {
      saving.value = true
      try {
        const formData = new FormData()
        
        // Add all form fields
        Object.keys(bookForm.value).forEach(key => {
          if (key !== 'existingImage' && bookForm.value[key]) {
            formData.append(key, bookForm.value[key])
          }
        })
        
        // Add image file if selected
        if (selectedFile.value) {
          formData.append('HinhAnh', selectedFile.value)
        }
        
        if (showEditModal.value) {
          await axios.put(`/books/${editingBook.value._id}`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
          })
        } else {
          await axios.post('/books', formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
          })
        }
        closeModal()
        loadBooks()
      } catch (error) {
        console.error('Save book error:', error)
        alert('Có lỗi xảy ra khi lưu sách')
      } finally {
        saving.value = false
      }
    }

    const deleteBook = async (id) => {
      if (confirm('Bạn có chắc muốn xóa sách này?')) {
        try {
          await axios.delete(`/books/${id}`)
          alert('Xóa sách thành công')
          loadBooks()
        } catch (error) {
          console.error('Delete book error:', error)
          // Hiển thị thông báo lỗi chi tiết từ backend
          const errorMessage = error.response?.data?.error || 'Có lỗi xảy ra khi xóa sách'
          alert(errorMessage)
          // KHÔNG reload books khi có lỗi
        }
      }
    }

    const closeModal = () => {
      showAddModal.value = false
      showEditModal.value = false
      editingBook.value = null
      selectedFile.value = null
      imagePreview.value = null
      bookForm.value = {
        MaSach: '',
        TenSach: '',
        TacGia: '',
        TheLoai: '',
        SoQuyen: '',
        NamXuatBan: new Date().getFullYear(),
        MaNXB: '',
        existingImage: null
      }
    }

    onMounted(() => {
      loadBooks()
      loadPublishers()
    })

    return {
      books,
      publishers,
      loading,
      saving,
      searchQuery,
      showAddModal,
      showEditModal,
      bookForm,
      imagePreview,
      handleSearch,
      handleFileChange,
      getImageUrl,
      editBook,
      saveBook,
      deleteBook,
      closeModal
    }
  }
}
</script>

<style scoped>
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
}

.search-section {
  margin-bottom: 2rem;
}

.search-section .form-control {
  max-width: 300px;
}

.table-responsive {
  background: white;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}

.form-actions {
  display: flex;
  gap: 1rem;
  margin-top: 1.5rem;
}

.btn-secondary {
  background-color: #6c757d;
  color: white;
}

.btn-secondary:hover {
  background-color: #545b62;
}

.book-thumbnail {
  width: 50px;
  height: 70px;
  object-fit: cover;
  border-radius: 4px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  display: block;
}

.no-image {
  width: 50px;
  height: 70px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 4px;
  font-size: 1.5rem;
  color: white;
}

.image-preview {
  margin-top: 1rem;
  text-align: center;
}

.image-preview img {
  max-width: 200px;
  max-height: 250px;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}

.image-preview small {
  display: block;
  margin-top: 0.5rem;
  color: #6c757d;
}
</style>