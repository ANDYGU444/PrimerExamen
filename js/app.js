const btnEnvio = document.querySelector('#btnGuardar'); // ← corrección mínima

// ┌────── 1. NOMBRE DE TU BASE (cambia por el nombre de tu proyecto)
const DB_NAME = 'TareasDB';   // ← MODIFICAR

// ┌────── 2. NOMBRE DE LA TABLA (cambia por tu entidad)
const STORE   = 'tareas';           // ← MODIFICAR

// ┌────── 3. VERSIÓN: súbela en +1 si cambias estructura (columnas, índices)
const VERSION = 1;                 // ← MODIFICAR (solo cuando toques esquema, osea cuando se modifique)

// ┌────── 4. SELECTOR del <ul> / <div> donde pintarás la lista
const LISTA_SELECTOR = '#lista';   // ← corrección mínima

/* ========================================================================
   VARIABLES GLOBALES (NO TOCAR)
   ========================================================================
   db      -> conexión abierta a IndexedDB
   editId  -> id del registro que estamos editando (null = alta)
   listaEl -> elemento del DOM donde se pintan los resultados
   ======================================================================== */
let db;
let editId = null;
const listaEl = document.querySelector(LISTA_SELECTOR);

/* ========================================================================
   1. ABRIR (o crear) LA BASE DE DATOS
   ======================================================================== */
async function abrirDB() {
    db = await idb.openDB(DB_NAME, VERSION, {
        upgrade(db, oldV, newV, tx) {
            if (!db.objectStoreNames.contains(STORE)) {
                const store = db.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true });
            }
        }
    });
}

/* ========================================================================
   2. CRUD BÁSICO (NO TOCAR SALVO NOMBRES DE FUNCIÓN si quieres)
   ======================================================================== */

/* 2.1 CREATE ------------------------------------------------------------- */
async function crearRegistro(datos) {
    const tx = db.transaction(STORE, 'readwrite');
    const id = await tx.store.add(datos); // ← inserta y devuelve el id nuevo
    await tx.done;
    return id;
}

/* 2.2 READ (todos) ------------------------------------------------------ */
async function leerTodos() {
    const tx = db.transaction(STORE, 'readonly');
    const tareas = await tx.store.getAll(); 
    await tx.done;
    return tareas;
}

/* 2.3 READ (uno solo) ---------------------------------------------------- */
async function leerPorId(id) {
    const tx = db.transaction(STORE, 'readonly');
    const reg = await tx.store.get(id); 
    await tx.done;
    return reg;
}

/* 2.4 UPDATE ------------------------------------------------------------- */
async function actualizarRegistro(datos) {
    const tx = db.transaction(STORE, 'readwrite');
    await tx.store.put(datos); 
    await tx.done;
}

/* 2.5 DELETE ------------------------------------------------------------- */
async function borrarRegistro(id) {
    const tx = db.transaction(STORE, 'readwrite');
    await tx.store.delete(id);
    await tx.done;
}

/* ========================================================================
   3. PINTAR LA LISTA (MODIFICAR SOLO HTML / CAMPOS)
   ======================================================================== */
async function pintarLista() {
    const tareas = await leerTodos();
    listaEl.innerHTML = ''; 

    // Se asume que el contenedor es un <tbody> dentro de una <table>
    tareas.forEach(reg => { 
        const fila = document.createElement('tr');

        // Columna ID
        const colId = document.createElement('td');
        colId.textContent = reg.id;

        // Columna tarea
        const colTarea = document.createElement('td');
        colTarea.textContent = reg.tareas || '';

        // Columna descripción
        const colDesc = document.createElement('td');
        colDesc.textContent = reg.descripcion || '';

        // Columna fecha
        const colFecha = document.createElement('td');
        colFecha.textContent = reg.fecha || '';

        // Columna completada (checkbox)
        const colCheck = document.createElement('td');
        const check = document.createElement('input');
        check.type = 'checkbox';
        check.checked = reg.completada || false;
        check.addEventListener('change', async () => {
            reg.completada = check.checked;
            await actualizarRegistro(reg);
            await pintarLista();
        });
        colCheck.appendChild(check);

        // Columna acciones (editar/borrar)
        const colAcciones = document.createElement('td');

        // Botón EDITAR
        const btnEdit = document.createElement('button');
        btnEdit.textContent = 'Editar';
        btnEdit.title = 'Editar tarea';
        btnEdit.onclick = () => cargarFormulario(reg);

        // Botón BORRAR
        const btn = document.createElement('button');
        btn.textContent = 'Borrar';
        btn.title = 'Eliminar tarea';
        btn.onclick = async () => {
            await borrarRegistro(reg.id);
            await pintarLista();
        };

        // Si está completada, tachamos el texto
        if (reg.completada) colTarea.classList.add('completada');

        colAcciones.append(btnEdit, btn);
        fila.append(colId, colTarea, colDesc, colFecha, colCheck, colAcciones);
        listaEl.appendChild(fila);
    });
}

/* ========================================================================
   4. MANEJO DEL FORMULARIO (MODIFICAR SELECTORES y CAMPOS)
   ======================================================================== */
const formulario = document.querySelector('#formTareas'); 
const campos = { 
    tareas:  document.querySelector('#tarea'), 
    descripcion: document.querySelector('#descripcion'), 
    fecha:  document.querySelector('#fecha')
};

formulario.addEventListener('submit', async e => {
    e.preventDefault();

    // Validación básica
    if (!campos.tareas.value.trim()) {
        alert('Por favor, escribe el nombre de la tarea antes de guardar.');
        return;
    }

    // 4.3 Armar objeto con los valores del form 
    const datos = {
        tareas: campos.tareas.value.trim(),
        descripcion: campos.descripcion.value.trim(),
        fecha: campos.fecha.value.trim(),
        completada: false
    };

    // 4.4 Si estamos editando, añadimos el id
    if (editId) datos.id = editId;

    // 4.5 Guardar (add o put)
    if (editId) {
        await actualizarRegistro(datos);
        btnEnvio.textContent = 'Guardar Tarea';
        editId = null;
    } else {
        await crearRegistro(datos);
    }

    // 4.6 Resetear estado y form
    formulario.reset();
    await pintarLista();
});

/* ========================================================================
   5. CARGAR FORMULARIO EN MODO EDICIÓN (NO TOCAR)
   ======================================================================== */
function cargarFormulario(reg) {
    editId = reg.id; 
    campos.tareas.value  = reg.tareas  || '';
    campos.descripcion.value = reg.descripcion || '';
    campos.fecha.value  = reg.fecha  || '';
    btnEnvio.textContent = 'Guardar cambios'; 
}

/* ========================================================================
   6. ARRANCAR LA APLICACIÓN (NO TOCAR)
   ======================================================================== */
window.addEventListener('DOMContentLoaded', async () => {
    await abrirDB();
    await pintarLista();
});
