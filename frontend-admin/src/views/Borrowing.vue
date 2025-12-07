<template>
  <div class="borrowing-management">
    <div class="container">
      <div class="page-header">
        <h1>Quản Lý Mượn Sách</h1>
      </div>

      <div class="filter-tabs">
        <button 
          v-for="status in statusFilters" 
          :key="status.value"
          @click="selectedStatus = status.value; loadRequests()"
          :class="['tab-btn', { active: selectedStatus === status.value }]"
        >
          {{ status.label }}
        </button>
      </div>

      <div v-if="loading" class="loading">Loading requests...</div>

      <div v-else-if="requests.length > 0" class="table-responsive">
        <table class="table">
          <thead>
            <tr>
              <th>Độc Giả</th>
              <th>Sách</th>
              <th>Ngày Mượn</th>
              <th>Ngày Phải Trả</th>
              <th>Trạng Thái</th>
              <th>Hành Động</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="request in requests" :key="request._id">
              <td>
                {{ request.MaDocGia?.HoLot }} {{ request.MaDocGia?.Ten }}
                <br>
                <small>{{ request.MaDocGia?.Email }}</small>
              </td>
              <td>
                {{ request.MaSach?.TenSach }}
                <br>
                <small>{{ request.MaSach?.TacGia }}</small>
              </td>
              <td>{{ formatDate(request.NgayMuon) }}</td>
              <td>{{ formatDate(request.NgayPhaiTra) }}</td>
              <td>
                <span :class="['badge', 'badge-' + getStatusClass(request.TrangThai)]">
                  {{ request.TrangThai }}
                </span>
                <div v-if="request.TrangThai === 'Quá hạn' && request.calculatedFine" class="overdue-info">
                  <small style="color: red;">
                    Quá hạn: {{ request.overdueDays }} ngày<br>
                    Phí phạt: {{ request.calculatedFine.toLocaleString('vi-VN') }} VNĐ
                  </small>
                </div>
              </td>
              <td>
                <button 
                  v-if="request.TrangThai === 'Chờ duyệt'"
                  @click="approveRequest(request._id)"
                  class="btn btn-success btn-small"
                >
                  Duyệt
                </button>
                <button 
                  v-if="request.TrangThai === 'Chờ duyệt'"
                  @click="showRejectModal(request)"
                  class="btn btn-danger btn-small"
                >
                  Từ chối
                </button>
                <button 
                  v-if="['Đang mượn', 'Quá hạn'].includes(request.TrangThai)"
                  @click="showReturnModal(request)"
                  class="btn btn-primary btn-small"
                >
                  Trả sách
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-else class="no-data">
        <p>Không có yêu cầu nào</p>
      </div>

      <!-- Reject Modal -->
      <div v-if="showRejectModalFlag" class="modal-overlay" @click="closeRejectModal">
        <div class="modal" @click.stop>
          <h2>Từ Chối Yêu Cầu</h2>
          <form @submit.prevent="rejectRequest">
            <div class="form-group">
              <label>Lý do từ chối:</label>
              <textarea v-model="rejectReason" class="form-control" rows="3" required></textarea>
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-danger" :disabled="processing">Từ Chối</button>
              <button type="button" @click="closeRejectModal" class="btn btn-secondary">Hủy</button>
            </div>
          </form>
        </div>
      </div>

      <!-- Return Modal -->
      <div v-if="showReturnModalFlag" class="modal-overlay" @click="closeReturnModal">
        <div class="modal" @click.stop>
          <h2>Trả Sách</h2>
          
          <div v-if="selectedRequest?.overdueDays > 0" class="alert alert-warning">
            ⚠️ Sách quá hạn {{ selectedRequest.overdueDays }} ngày
          </div>
          
          <form @submit.prevent="returnBook">
            <div class="form-group">
              <label>Phí phạt (VNĐ):</label>
              <input v-model.number="returnForm.PhiPhat" type="number" class="form-control" min="0" />
              <small v-if="selectedRequest?.calculatedFine > 0" class="text-muted">
                Tính tự động: {{ selectedRequest.calculatedFine.toLocaleString('vi-VN') }} VNĐ ({{ selectedRequest.overdueDays }} ngày × 5,000 VNĐ)
              </small>
            </div>
            <div class="form-group">
              <label>Ghi chú:</label>
              <textarea v-model="returnForm.GhiChu" class="form-control" rows="2"></textarea>
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary" :disabled="processing">Xác Nhận Trả</button>
              <button type="button" @click="closeReturnModal" class="btn btn-secondary">Hủy</button>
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
  name: 'Borrowing',
  setup() {
    const requests = ref([])
    const loading = ref(false)
    const processing = ref(false)
    const selectedStatus = ref('')
    const showRejectModalFlag = ref(false)
    const showReturnModalFlag = ref(false)
    const selectedRequest = ref(null)
    const rejectReason = ref('')
    const returnForm = ref({ PhiPhat: 0, GhiChu: '' })

    const statusFilters = [
      { value: '', label: 'Tất cả' },
      { value: 'Chờ duyệt', label: 'Chờ duyệt' },
      { value: 'Đang mượn', label: 'Đang mượn' },
      { value: 'Quá hạn', label: 'Quá hạn' },
      { value: 'Đã trả', label: 'Đã trả' }
    ]

    const loadRequests = async () => {
      loading.value = true
      try {
        const params = selectedStatus.value ? { status: selectedStatus.value } : {}
        const response = await axios.get('/borrowing/admin/requests', { params })
        requests.value = response.data.requests
      } catch (error) {
        console.error('Load requests error:', error)
      } finally {
        loading.value = false
      }
    }

    const approveRequest = async (id) => {
      processing.value = true
      try {
        await axios.post(`/borrowing/admin/approve/${id}`)
        loadRequests()
      } catch (error) {
        alert('Có lỗi khi duyệt yêu cầu')
      } finally {
        processing.value = false
      }
    }

    const showRejectModal = (request) => {
      selectedRequest.value = request
      showRejectModalFlag.value = true
    }

    const rejectRequest = async () => {
      processing.value = true
      try {
        await axios.post(`/borrowing/admin/reject/${selectedRequest.value._id}`, {
          LyDoTuChoi: rejectReason.value
        })
        closeRejectModal()
        loadRequests()
      } catch (error) {
        alert('Có lỗi khi từ chối yêu cầu')
      } finally {
        processing.value = false
      }
    }

    const showReturnModal = (request) => {
      selectedRequest.value = request
      // Auto-fill calculated fine if available
      const calculatedFine = request.calculatedFine || 0
      returnForm.value = { 
        PhiPhat: calculatedFine, 
        GhiChu: request.overdueDays > 0 
          ? `Quá hạn ${request.overdueDays} ngày. Phí phạt: ${calculatedFine.toLocaleString('vi-VN')} VNĐ` 
          : ''
      }
      showReturnModalFlag.value = true
    }

    const returnBook = async () => {
      processing.value = true
      try {
        await axios.post(`/borrowing/admin/return/${selectedRequest.value._id}`, returnForm.value)
        closeReturnModal()
        loadRequests()
      } catch (error) {
        alert('Có lỗi khi xử lý trả sách')
      } finally {
        processing.value = false
      }
    }

    const closeRejectModal = () => {
      showRejectModalFlag.value = false
      selectedRequest.value = null
      rejectReason.value = ''
    }

    const closeReturnModal = () => {
      showReturnModalFlag.value = false
      selectedRequest.value = null
      returnForm.value = { PhiPhat: 0, GhiChu: '' }
    }

    const getStatusClass = (status) => {
      const classes = {
        'Chờ duyệt': 'warning',
        'Đang mượn': 'primary',
        'Đã trả': 'success',
        'Quá hạn': 'danger',
        'Từ chối': 'danger'
      }
      return classes[status] || 'secondary'
    }

    const formatDate = (dateString) => {
      return new Date(dateString).toLocaleDateString('vi-VN')
    }

    onMounted(() => {
      loadRequests()
    })

    return {
      requests,
      loading,
      processing,
      selectedStatus,
      statusFilters,
      showRejectModalFlag,
      showReturnModalFlag,
      rejectReason,
      returnForm,
      loadRequests,
      approveRequest,
      showRejectModal,
      rejectRequest,
      showReturnModal,
      returnBook,
      closeRejectModal,
      closeReturnModal,
      getStatusClass,
      formatDate
    }
  }
}
</script>

<style scoped>
.filter-tabs {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 2rem;
  flex-wrap: wrap;
}

.tab-btn {
  padding: 0.5rem 1rem;
  border: 1px solid #ddd;
  background: white;
  color: #666;
  border-radius: 20px;
  cursor: pointer;
  transition: all 0.3s;
}

.tab-btn.active {
  background-color: #007bff;
  color: white;
  border-color: #007bff;
}

.no-data {
  text-align: center;
  padding: 3rem;
  background: white;
  border-radius: 8px;
}

.form-actions {
  display: flex;
  gap: 1rem;
  margin-top: 1rem;
}

.alert-warning {
  background-color: #fff3cd;
  border: 1px solid #ffc107;
  color: #856404;
  padding: 0.75rem;
  border-radius: 4px;
  margin-bottom: 1rem;
}

.overdue-info {
  margin-top: 0.25rem;
}

.text-muted {
  color: #6c757d;
  font-size: 0.875rem;
  display: block;
  margin-top: 0.25rem;
}
</style>