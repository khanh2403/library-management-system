<template>
  <div class="publishers-management">
    <div class="container">
      <div class="page-header">
        <h1>Quản Lý Nhà Xuất Bản</h1>
        <button @click="showAddModal = true" class="btn btn-success">
          Thêm Nhà Xuất Bản
        </button>
      </div>

      <div v-if="loading" class="loading">Loading publishers...</div>

      <div v-else-if="publishers.length > 0" class="table-responsive">
        <table class="table">
          <thead>
            <tr>
              <th>Mã NXB</th>
              <th>Tên Nhà Xuất Bản</th>
              <th>Địa Chỉ</th>
              <th>Hành Động</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="publisher in publishers" :key="publisher._id">
              <td>{{ publisher.MaNXB }}</td>
              <td>{{ publisher.TenNXB }}</td>
              <td>{{ publisher.DiaChi }}</td>
              <td>
                <button @click="editPublisher(publisher)" class="btn btn-warning btn-small">
                  Sửa
                </button>
                <button @click="deletePublisher(publisher._id)" class="btn btn-danger btn-small">
                  Xóa
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-else class="no-data">
        <p>Chưa có nhà xuất bản nào</p>
      </div>

      <!-- Publisher Modal -->
      <div v-if="showAddModal || showEditModal" class="modal-overlay" @click="closeModal">
        <div class="modal" @click.stop>
          <h2>{{ showEditModal ? 'Sửa Nhà Xuất Bản' : 'Thêm Nhà Xuất Bản Mới' }}</h2>
          <form @submit.prevent="savePublisher">
            <div class="form-group">
              <label>Mã NXB:</label>
              <input 
                v-model="publisherForm.MaNXB" 
                :disabled="showEditModal"
                class="form-control" 
                required 
              />
            </div>
            <div class="form-group">
              <label>Tên Nhà Xuất Bản:</label>
              <input 
                v-model="publisherForm.TenNXB" 
                class="form-control" 
                required 
              />
            </div>
            <div class="form-group">
              <label>Địa Chỉ:</label>
              <textarea 
                v-model="publisherForm.DiaChi" 
                class="form-control" 
                rows="3" 
                required
              ></textarea>
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary" :disabled="saving">
                {{ saving ? 'Đang lưu...' : 'Lưu' }}
              </button>
              <button type="button" @click="closeModal" class="btn btn-secondary">
                Hủy
              </button>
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
  name: 'Publishers',
  setup() {
    const publishers = ref([])
    const loading = ref(false)
    const saving = ref(false)
    const showAddModal = ref(false)
    const showEditModal = ref(false)
    const editingPublisher = ref(null)
    const publisherForm = ref({
      MaNXB: '',
      TenNXB: '',
      DiaChi: ''
    })

    const loadPublishers = async () => {
      loading.value = true
      try {
        const response = await axios.get('/publishers')
        publishers.value = response.data.publishers
      } catch (error) {
        console.error('Load publishers error:', error)
      } finally {
        loading.value = false
      }
    }

    const editPublisher = (publisher) => {
      editingPublisher.value = publisher
      publisherForm.value = {
        MaNXB: publisher.MaNXB,
        TenNXB: publisher.TenNXB,
        DiaChi: publisher.DiaChi
      }
      showEditModal.value = true
    }

    const savePublisher = async () => {
      saving.value = true
      try {
        if (showEditModal.value) {
          await axios.put(`/publishers/${editingPublisher.value._id}`, {
            TenNXB: publisherForm.value.TenNXB,
            DiaChi: publisherForm.value.DiaChi
          })
        } else {
          await axios.post('/publishers', publisherForm.value)
        }
        closeModal()
        loadPublishers()
      } catch (error) {
        console.error('Save publisher error:', error)
        alert('Có lỗi xảy ra khi lưu nhà xuất bản')
      } finally {
        saving.value = false
      }
    }

    const deletePublisher = async (id) => {
      if (confirm('Bạn có chắc muốn xóa nhà xuất bản này?')) {
        try {
          await axios.delete(`/publishers/${id}`)
          loadPublishers()
        } catch (error) {
          console.error('Delete publisher error:', error)
          alert('Có lỗi xảy ra khi xóa nhà xuất bản')
        }
      }
    }

    const closeModal = () => {
      showAddModal.value = false
      showEditModal.value = false
      editingPublisher.value = null
      publisherForm.value = {
        MaNXB: '',
        TenNXB: '',
        DiaChi: ''
      }
    }

    onMounted(() => {
      loadPublishers()
    })

    return {
      publishers,
      loading,
      saving,
      showAddModal,
      showEditModal,
      publisherForm,
      editPublisher,
      savePublisher,
      deletePublisher,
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

.table-responsive {
  background: white;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}

.no-data {
  text-align: center;
  padding: 3rem;
  background: white;
  border-radius: 8px;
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
</style>