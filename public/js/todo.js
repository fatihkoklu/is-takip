const API_BASE = "/is-takip/backend/todo";

let currentEditingTask = null;

const toastContainer = document.getElementById("toastContainer");
const confirmModal = document.getElementById("confirmModal");
const confirmMessage = document.getElementById("confirmMessage");
const confirmOkBtn = document.getElementById("confirmOkBtn");
const confirmCancelBtn = document.getElementById("confirmCancelBtn");

const taskContextMenu = document.getElementById("taskContextMenu");
const listContextMenu = document.getElementById("listContextMenu");

console.log("todo.js dosyası yüklendi.");

document.addEventListener("DOMContentLoaded", () => {
  loadLists();
  document.getElementById("addListBtn").addEventListener("click", createNewList);
  document.getElementById("editTaskCancelBtn").addEventListener("click", closeEditTaskModal);
  document.getElementById("editTaskForm").addEventListener("submit", submitEditTaskForm);
  document.getElementById("addSubtaskBtn").addEventListener("click", addSubtaskHandler);
  document.getElementById("deleteTaskBtn").addEventListener("click", deleteTaskHandler);

  window.addEventListener("click", (e) => {
    if (!confirmModal.contains(e.target)) {
      hideConfirmModal();
    }
    taskContextMenu.style.display = "none";
    listContextMenu.style.display = "none";
  });
});

function showToast(message, type = "info") {
  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  toastContainer.appendChild(toast);

  toast.onclick = () => toast.remove();

  setTimeout(() => {
    toast.classList.add("opacity-0");
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

let confirmResolveFunc;
function confirmDialog(message) {
  return new Promise((resolve) => {
    confirmMessage.textContent = message;
    confirmModal.classList.add("active");
    confirmResolveFunc = resolve;
  });
}
function resolveConfirm(result) {
  confirmModal.classList.remove("active");
  if (confirmResolveFunc) {
    confirmResolveFunc(result);
    confirmResolveFunc = null;
  }
}
function hideConfirmModal() {
  confirmModal.classList.remove("active");
  if (confirmResolveFunc) {
    confirmResolveFunc(false);
    confirmResolveFunc = null;
  }
}

async function loadLists() {
  try {
    const res = await fetch(`${API_BASE}/get_lists.php`);
    if (!res.ok) throw new Error("Liste yüklenemedi");
    const lists = await res.json();
    renderLists(lists);
  } catch (err) {
    showToast("Liste yüklenirken hata oluştu", "error");
  }
}

function renderLists(lists) {
  const container = document.getElementById("listsContainer");
  container.innerHTML = "";

  lists.forEach(list => {
    const listEl = document.createElement("div");
    listEl.className = "rounded-lg p-4 flex flex-col";
    listEl.style.backgroundColor = "#1e293b";
    listEl.dataset.listId = list.id;

    const titleInput = document.createElement("input");
    titleInput.value = list.title;
    titleInput.className = "bg-[#273449] rounded p-2 mb-4 text-white font-semibold focus:outline-none border border-[#3b82f6]";
    titleInput.addEventListener("change", () => updateListTitle(list.id, titleInput.value));
    listEl.appendChild(titleInput);

    const taskContainer = document.createElement("div");
    taskContainer.className = "flex-grow overflow-y-auto max-h-96 rounded p-2 space-y-2";
    taskContainer.style.backgroundColor = "#273449";
    taskContainer.dataset.listId = list.id;

    list.tasks.forEach(task => {
      const taskEl = createTaskElement(task);
      taskContainer.appendChild(taskEl);
    });

    listEl.appendChild(taskContainer);

    const newTaskInput = document.createElement("input");
    newTaskInput.placeholder = "Yeni görev ekle...";
    newTaskInput.className = "mt-4 p-2 rounded bg-[#273449] border border-[#3b82f6] text-white focus:outline-none";
    newTaskInput.addEventListener("keypress", (e) => {
      if (e.key === "Enter" && newTaskInput.value.trim()) {
        createNewTask(list.id, null, newTaskInput.value.trim());
        newTaskInput.value = "";
      }
    });
    listEl.appendChild(newTaskInput);

    listEl.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      openListContextMenu(e.pageX, e.pageY, list);
    });

    container.appendChild(listEl);

    initSortable(taskContainer, list.id);
  });
}

function createTaskElement(task) {
  const taskEl = document.createElement("div");
  taskEl.className = "task-card";
  taskEl.dataset.taskId = task.id;

  applyPriorityClasses(taskEl, task.priority);

  const titleEl = document.createElement("h3");
  titleEl.className = "font-semibold text-lg truncate";
  titleEl.textContent = task.title;
  taskEl.appendChild(titleEl);

  const infoRow = document.createElement("div");
  infoRow.className = "flex justify-between text-sm text-gray-300 mt-1";

  const assignedEl = document.createElement("span");
  assignedEl.textContent = task.assigned_to ? `Atanan: ${task.assigned_to}` : "";
  infoRow.appendChild(assignedEl);

  const dueEl = document.createElement("span");
  dueEl.textContent = task.due_date ? `Bitiş: ${task.due_date}` : "";
  infoRow.appendChild(dueEl);

  taskEl.appendChild(infoRow);

  if (task.subtasks && task.subtasks.length > 0) {
    const subtaskContainer = document.createElement("div");
    subtaskContainer.className = "ml-4 border-l border-gray-600 pl-4";

    task.subtasks.forEach(subtask => {
      const subtaskEl = createTaskElement(subtask);
      subtaskContainer.appendChild(subtaskEl);
    });

    taskEl.appendChild(subtaskContainer);
  }

  taskEl.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    openTaskContextMenu(e.pageX, e.pageY, task);
  });

  taskEl.addEventListener("click", () => {
    console.log("Görev kartı tıklandı, modal açılıyor...");
    openEditTaskModal(task);
  });

  return taskEl;
}

function applyPriorityClasses(taskEl, priority) {
  taskEl.classList.remove("priority-mavi", "priority-sari", "bg-[#273449]");
  if (priority === "mavi") {
    taskEl.classList.add("priority-mavi");
  } else if (priority === "sarı") {
    taskEl.classList.add("priority-sari");
  } else {
    taskEl.classList.add("bg-[#273449]");
  }
}

function initSortable(container, listId) {
  new Sortable(container, {
    group: "tasks-group",
    animation: 150,
    onEnd: async (evt) => {
      const taskId = evt.item.dataset.taskId;
      const newListId = evt.to.closest('[data-list-id]').dataset.listId;

      try {
        const res = await fetch(`${API_BASE}/update_task.php`, {
          method: "POST",
          headers: {"Content-Type": "application/json"},
          body: JSON.stringify({ id: taskId, list_id: newListId }),
        });
        const data = await res.json();
        if (data.status !== "success") throw new Error(data.message || "Güncelleme başarısız");
        await loadLists();
      } catch (err) {
        showToast("Görev güncellenirken hata: " + err.message, "error");
      }
    }
  });
}

function openTaskContextMenu(x, y, task) {
  taskContextMenu.innerHTML = "";

  const editOption = document.createElement("div");
  editOption.textContent = "Görevi Düzenle";
  editOption.onclick = () => {
    openEditTaskModal(task);
    taskContextMenu.style.display = "none";
  };
  taskContextMenu.appendChild(editOption);

  const priorities = [
    { label: "Normal", value: "normal" },
    { label: "Mavi", value: "mavi" },
    { label: "Sarı", value: "sarı" },
  ];

  priorities.forEach(({ label, value }) => {
    const opt = document.createElement("div");
    opt.textContent = `${label} Öncelik Ver`;
    opt.onclick = async () => {
      await updateTaskPriority(task.id, value);
      taskContextMenu.style.display = "none";
      await loadLists();
    };
    taskContextMenu.appendChild(opt);
  });

  const deleteOption = document.createElement("div");
  deleteOption.textContent = "Görevi Sil";
  deleteOption.style.color = "#ef4444";
  deleteOption.onclick = async () => {
    if (await confirmDialog("Görevi silmek istediğinize emin misiniz?")) {
      await deleteTask(task.id);
      taskContextMenu.style.display = "none";
      await loadLists();
      showToast("Görev silindi", "success");
    }
  };
  taskContextMenu.appendChild(deleteOption);

  positionContextMenu(taskContextMenu, x, y);
}

function openListContextMenu(x, y, list) {
  listContextMenu.innerHTML = "";

  const deleteOption = document.createElement("div");
  deleteOption.textContent = "Listeyi Sil";
  deleteOption.style.color = "#ef4444";
  deleteOption.onclick = async () => {
    if (await confirmDialog("Listeyi silmek istediğinize emin misiniz?")) {
      await deleteList(list.id);
      listContextMenu.style.display = "none";
      await loadLists();
      showToast("Liste silindi", "success");
    }
  };
  listContextMenu.appendChild(deleteOption);

  positionContextMenu(listContextMenu, x, y);
}

function positionContextMenu(menu, x, y) {
  const winW = window.innerWidth;
  const winH = window.innerHeight;
  menu.style.display = "block";
  const rect = menu.getBoundingClientRect();
  if (x + rect.width > winW) x = winW - rect.width - 10;
  if (y + rect.height > winH) y = winH - rect.height - 10;
  menu.style.left = x + "px";
  menu.style.top = y + "px";
}

async function updateTaskPriority(taskId, priority) {
  try {
    const res = await fetch(`${API_BASE}/update_task.php`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: taskId, priority }),
    });
    const data = await res.json();
    if (data.status !== "success") throw new Error(data.message || "Güncelleme başarısız");
  } catch (err) {
    showToast("Öncelik güncellenirken hata: " + err.message, "error");
  }
}

async function submitEditTaskForm(e) {
  e.preventDefault();
  if (!currentEditingTask) return;

  const newTitle = document.getElementById("editTaskTitle").value.trim();
  const newDesc = document.getElementById("editTaskDescription").value.trim();
  const newDueDate = document.getElementById("editTaskDueDate").value;
  const newAssignedTo = document.getElementById("editTaskAssignedTo").value;
  const newPriority = document.getElementById("editTaskPriority").value;

  if (!newTitle) {
    showToast("Başlık boş olamaz.", "error");
    return;
  }

  try {
    const res = await fetch(`${API_BASE}/update_task.php`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: currentEditingTask.id,
        title: newTitle,
        description: newDesc,
        due_date: newDueDate,
        assigned_to: newAssignedTo || null,
        priority: newPriority,
      }),
    });
    const data = await res.json();
    if (data.status === "success") {
      closeEditTaskModal();
      await loadLists();
      showToast("Görev güncellendi", "success");
    } else {
      showToast("Güncelleme başarısız: " + (data.message || ""), "error");
    }
  } catch (err) {
    showToast("Hata: " + err.message, "error");
  }
}

async function addSubtaskHandler() {
  const input = document.getElementById("newSubtaskInput");
  const val = input.value.trim();
  if (!val) {
    showToast("Alt görev başlığı boş olamaz.", "error");
    return;
  }
  await createNewTask(currentEditingTask.list_id, currentEditingTask.id, val);
  input.value = "";
  await loadLists();
  openEditTaskModal(currentEditingTask);
  showToast("Alt görev eklendi", "success");
}

async function deleteTaskHandler() {
  console.log("deleteTaskHandler çalıştı");
  if (!currentEditingTask) {
    console.log("currentEditingTask yok!");
    alert("currentEditingTask yok!");
    return;
  }
  if (await confirmDialog("Bu görevi silmek istediğinize emin misiniz?")) {
    console.log("Onaylandı, deleteTask çağrılıyor, id:", currentEditingTask.id);
    const success = await deleteTask(currentEditingTask.id);
    console.log("deleteTask'dan dönen:", success);
    if (success) {
      closeEditTaskModal();
      showToast("Görev silindi", "success");
    }
  } else {
    console.log("Silme işlemi iptal edildi");
  }
}


async function deleteListHandler(listId) {
  if (await confirmDialog("Bu listeyi silmek istediğinize emin misiniz?")) {
    const success = await deleteList(listId);
    if (success) {
      showToast("Liste silindi", "success");
    }
  }
}

async function createNewTask(listId, parentTaskId, title) {
  try {
    const res = await fetch(`${API_BASE}/create_task.php`, {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({
        list_id: listId,
        parent_task_id: parentTaskId,
        title: title,
        description: "",
        priority: "normal",
      }),
    });
    const data = await res.json();
    if (data.status === "success") {
      await loadLists();
    } else {
      showToast("Görev oluşturulamadı: " + (data.message || ""), "error");
    }
  } catch (e) {
    showToast("Hata: " + e.message, "error");
  }
}
async function deleteList(listId) {
  try {
    const res = await fetch(`${API_BASE}/delete_list.php`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: listId }),
    });
    const data = await res.json();

    console.log("deleteList response:", data);

    if (data.status === "success") {
      await loadLists();
      showToast("Liste silindi", "success");
      return true;
    } else {
      showToast("Liste silinemedi: " + (data.message || ""), "error");
      return false;
    }
  } catch (err) {
    showToast("Liste silinirken hata: " + err.message, "error");
    return false;
  }
}
// Silme fonksiyonu - sadece görev id ile çalışıyor
async function deleteTask(taskId) {
  try {
    const res = await fetch(`${API_BASE}/delete_task.php`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: taskId }),
    });
    const data = await res.json();
    if (data.status === "success") {
      console.log("Görev başarıyla silindi");
      await loadLists();
      return true;
    } else {
      console.error("Görev silinemedi:", data.message);
      return false;
    }
  } catch (err) {
    console.error("DeleteTask fetch hatası:", err);
    return false;
  }
}

// Modal veya başka yerde silme butonuna event bağlama
document.getElementById("deleteTaskBtn").addEventListener("click", async () => {
  if (!currentEditingTask || !currentEditingTask.id) {
    alert("Silinecek görev seçili değil!");
    return;
  }
  const confirmed = confirm("Bu görevi silmek istediğinize emin misiniz?");
  if (confirmed) {
    const success = await deleteTask(currentEditingTask.id);
    if (success) {
      closeEditTaskModal();
      alert("Görev silindi");
    }
  }
});



async function updateListTitle(listId, newTitle) {
  try {
    const res = await fetch(`${API_BASE}/update_list.php`, {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({ id: listId, title: newTitle }),
    });
    const data = await res.json();
    if (data.status !== "success") {
      showToast("Liste güncellenemedi: " + (data.message || ""), "error");
    }
  } catch (err) {
    showToast("Liste başlığı güncellenirken hata: " + err.message, "error");
  }
}

async function createNewList() {
  const title = prompt("Yeni listenin başlığını girin:");
  if (!title) return;
  try {
    const res = await fetch(`${API_BASE}/create_list.php`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title }),
    });
    const data = await res.json();
    if (data.status === "success") {
      await loadLists();
      showToast("Liste oluşturuldu", "success");
    } else {
      showToast("Liste oluşturulamadı: " + (data.message || ""), "error");
    }
  } catch (err) {
    showToast("Liste oluştururken hata: " + err.message, "error");
  }
}

function openEditTaskModal(task) {
  console.log("openEditTaskModal çağrıldı:", task);
  currentEditingTask = task;

  document.getElementById("editTaskTitle").value = task.title;
  document.getElementById("editTaskDescription").value = task.description;
  document.getElementById("editTaskDueDate").value = task.due_date || "";
  document.getElementById("editTaskAssignedTo").value = task.assigned_to || "";
  document.getElementById("editTaskPriority").value = task.priority || "normal";

  renderSubtasks(task.subtasks || []);

  document.getElementById("editTaskModal").classList.remove("hidden");
}

function closeEditTaskModal() {
  currentEditingTask = null;
  document.getElementById("editTaskModal").classList.add("hidden");
}

function renderSubtasks(subtasks) {
  const container = document.getElementById("subtasksContainer");
  container.innerHTML = "";

  subtasks.forEach(subtask => {
    const div = document.createElement("div");
    div.className = "p-2 bg-[#273449] rounded flex justify-between items-center";

    const span = document.createElement("span");
    span.textContent = subtask.title;
    div.appendChild(span);

    const delBtn = document.createElement("button");
    delBtn.textContent = "×";
    delBtn.className = "text-red-500 font-bold hover:text-red-700";
    delBtn.onclick = async () => {
      if (await confirmDialog("Alt görevi silmek istediğinize emin misiniz?")) {
        await deleteTask(subtask.id);
        await loadLists();
        openEditTaskModal(currentEditingTask);
        showToast("Alt görev silindi", "success");
      }
    };
    div.appendChild(delBtn);

    container.appendChild(div);
  });
}
