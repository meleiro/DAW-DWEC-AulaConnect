"use strict";

// Relacionamos cada provincia con un array de municipios
// para construir el desplegable dependiente.
const MUNICIPIOS = {
    ourense: [
        "Ourense",
        "Allariz",
        "Verín",
        "O Carballiño"
    ],

    pontevedra: [
        "Vigo",
        "Pontevedra",
        "Redondela",
        "Sanxenxo"
    ]
};

// Tamaño máximo del archivo expresado en bytes: 2 MB.
const MAX_ARCHIVO = 2 * 1024 * 1024;

// Tipos MIME admitidos.
// El navegador proporciona este dato mediante File.type.
const TIPOS_ARCHIVO = [
    "application/pdf",
    "image/png",
    "image/jpeg"
];


// AULACONNECT

// ============================================================
// REFERENCIAS A LOS ELEMENTOS DEL DOM
// ============================================================

// Obtenemos el formulario principal mediante su identificador.
const form = document.getElementById("inscripcion");

// Obtenemos todos los elementos que tienen la clase "paso".
// querySelectorAll devuelve una colección de elementos (NodeList).
const pasos = document.querySelectorAll(".paso");

// Botones de navegación y envío del formulario.
const btnSiguiente = document.getElementById("siguiente");
const btnAnterior = document.getElementById("anterior");
const btnEnviar = document.getElementById("enviar");

// Referencia al botón que permite guardar un borrador.
const btnGuardar = document.getElementById("guardar");

// Contenedores donde mostraremos información al usuario.
const resumenErrores = document.getElementById("resumen-errores");
const revision = document.getElementById("revision");
const estado = document.getElementById("estado");

// Contenedor de mensajes relacionados con el almacenamiento local.
const almacenamiento = document.getElementById("almacenamiento");

// Clave que identifica el borrador dentro de localStorage.
const CLAVE_BORRADOR = "aulaconnect_borrador";


// ============================================================
// PATRONES DE VALIDACIÓN
// ============================================================

// Teléfono de nueve cifras:
// ^        -> principio de la cadena.
// [46789]  -> primera cifra permitida.
// \d{8}    -> exactamente ocho cifras adicionales.
// $        -> final de la cadena.
const PATRON_TELEFONO = /^[46789]\d{8}$/;

// Código postal formado exactamente por cinco cifras.
const PATRON_CP = /^\d{5}$/;

// Patrón básico para comprobar el formato de un correo electrónico.
// [^\s@]+ -> uno o más caracteres que no sean espacios ni @.
// @       -> carácter obligatorio.
// \.      -> punto literal.
const PATRON_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Variable que almacena el paso en el que se encuentra el usuario.
// El formulario comienza en el primer paso.
let pasoActual = 1;


// ============================================================
// BLOQUE 1 · ACCESO AL DOM Y NAVEGACIÓN ENTRE PASOS
// ============================================================

/**
 * Actualiza la interfaz para mostrar únicamente el paso actual.
 *
 * También controla la visibilidad de los botones de navegación
 * y actualiza los indicadores de progreso.
 *
 * El parámetro numero todavía no se utiliza, ya que la función
 * trabaja directamente con la variable global pasoActual.
 */
function mostrarPaso(numero) {

    // Recorremos todos los fieldset que representan los pasos.
    pasos.forEach(function (paso) {

        // dataset permite acceder a los atributos data-* del HTML.
        // Por ejemplo, data-paso="2" se obtiene con dataset.paso.
        //
        // Number convierte el valor de texto en un número.
        const numero = Number(paso.dataset.paso);

        // Ocultamos todos los pasos excepto el paso actual.
        //
        // Si numero y pasoActual son diferentes, hidden será true.
        // Si son iguales, hidden será false.
        paso.hidden = numero !== pasoActual;

    });

    // Ocultamos el botón Anterior cuando estamos en el primer paso.
    btnAnterior.hidden = pasoActual === 1;

    // Ocultamos el botón Siguiente cuando estamos en el último paso.
    btnSiguiente.hidden = pasoActual === 3;

    // El botón Enviar solo se muestra en el tercer paso.
    btnEnviar.hidden = pasoActual !== 3;

    // Recorremos los tres indicadores de progreso.
    for (let numero = 1; numero <= 3; numero++) {

        // Construimos dinámicamente el identificador:
        // indicador-1, indicador-2 o indicador-3.
        const indicador = document.getElementById(
            `indicador-${numero}`
        );

        // Comprobamos si el indicador corresponde al paso actual.
        if (numero === pasoActual) {

            // aria-current indica a las tecnologías de asistencia
            // que este es el paso activo del formulario.
            indicador.setAttribute("aria-current", "step");

        } else {

            // Eliminamos el atributo de los pasos que no están activos.
            indicador.removeAttribute("aria-current");

        }

    }

}


// ============================================================
// BLOQUE 2 · VALIDACIÓN DE CAMPOS
// ============================================================

/**
 * Comprueba el estado de validación de un campo del formulario
 * y devuelve un mensaje descriptivo del error encontrado.
 *
 * @param {HTMLElement} campo - Control del formulario que se valida.
 * @returns {string} Mensaje de error o cadena vacía si es válido.
 */
function mensajeDe(campo) {

    // validity devuelve un objeto ValidityState.
    // Este objeto contiene propiedades booleanas que indican
    // qué restricciones de validación cumple o incumple el campo.
    const validez = campo.validity;

    // Si el campo cumple todas las restricciones,
    // devolvemos una cadena vacía para indicar que no hay errores.
    if (validez.valid) {

        return "";

    }

    // valueMissing es true cuando un campo obligatorio
    // no tiene el valor o la selección requerida.
    if (validez.valueMissing) {

        return "Este campo es obligatorio";

    }

    // typeMismatch indica que el valor no cumple el formato
    // esperado por determinados tipos de input, como email o url.
    if (validez.typeMismatch) {

        return "El formato no es válido";

    }

    // tooShort indica que el contenido no alcanza
    // la longitud mínima establecida mediante minlength.
    if (validez.tooShort) {

        // minLength permite consultar el atributo minlength.
        return `Introduce al menos ${campo.minLength} caracteres`;

    }

    // tooLong indica que el contenido supera
    // la longitud máxima establecida mediante maxlength.
    if (validez.tooLong) {

        // maxLength permite consultar el atributo maxlength.
        return `No superes ${campo.maxLength} caracteres`;

    }

    // patternMismatch indica que el valor no cumple
    // la expresión regular definida en el atributo pattern del HTML.
    if (validez.patternMismatch) {

        return "Formato incorrecto";

    }

    // rangeUnderflow indica que el valor es inferior
    // al mínimo permitido mediante el atributo min.
    //
    // Ejemplo: introducir 15 cuando la edad mínima es 18.
    if (validez.rangeUnderflow) {

        return `El valor mínimo es ${campo.min}`;

    }

    // rangeOverflow indica que el valor es superior
    // al máximo permitido mediante el atributo max.
    //
    // Ejemplo: introducir 125 cuando la edad máxima es 120.
    if (validez.rangeOverflow) {

        return `El valor máximo es ${campo.max}`;

    }

    // stepMismatch indica que el valor no respeta
    // los incrementos permitidos por el atributo step.
    //
    // Por ejemplo, introducir 18.5 en un campo numérico
    // que solamente admite números enteros.
    if (validez.stepMismatch) {

        return "Introduce un número válido";

    }

    // customError indica que hemos establecido un error
    // personalizado mediante el método setCustomValidity().
    if (validez.customError) {

        // Recuperamos el mensaje personalizado.
        return campo.validationMessage;

    }

    // Si existe otro error que no hemos contemplado anteriormente,
    // devolvemos el mensaje predeterminado del navegador.
    return campo.validationMessage;

}


/**
 * Muestra o elimina el mensaje de error de un campo.
 *
 * También actualiza el atributo aria-invalid, utilizado
 * para mejorar la accesibilidad y aplicar estilos CSS.
 *
 * @param {HTMLElement} campo - Control que queremos comprobar.
 * @returns {boolean} true si es válido; false si tiene errores.
 */
function pintarError(campo) {

    // Los botones radio del turno se validan conjuntamente,
    // ya que pertenecen al mismo grupo de selección.
    if (campo.name === "turno") {

        return validarTurno();

    }

    // Aplicamos las restricciones personalizadas antes
    // de consultar el estado de validación del campo.
    validarPersonalizado(campo);

    // Llamamos a mensajeDe() para obtener el posible error.
    // Si el campo es válido, recibiremos una cadena vacía.
    const mensaje = mensajeDe(campo);

    // Buscamos el elemento HTML donde mostraremos el error.
    //
    // Si campo.name es "correo", buscamos "correo-error".
    // Si campo.name es "edad", buscamos "edad-error".
    const elemError = document.getElementById(
        `${campo.name}-error`
    );

    // Comprobamos que el elemento existe antes de utilizarlo.
    // Esto evita errores al acceder a un elemento inexistente.
    if (elemError) {

        // textContent permite modificar el contenido de texto.
        //
        // Si mensaje es una cadena vacía, eliminamos el error.
        // Si contiene texto, mostramos el mensaje correspondiente.
        elemError.textContent = mensaje;

    }

    // Comprobamos si existe un mensaje de error.
    if (mensaje !== "") {

        // Indicamos que el campo no es válido.
        // El CSS puede utilizar este atributo para pintar el borde rojo.
        campo.setAttribute("aria-invalid", "true");

    } else {

        // Indicamos que el campo es válido.
        campo.setAttribute("aria-invalid", "false");

    }

    // La comparación devuelve un valor booleano:
    //
    // true  -> el mensaje está vacío y el campo es válido.
    // false -> existe un mensaje de error.
    return mensaje === "";

}


/**
 * Comprueba todos los controles de un paso del formulario.
 *
 * Muestra los errores encontrados y sitúa el foco
 * sobre el primer campo incorrecto.
 *
 * @param {number} numero - Número del paso que queremos validar.
 * @returns {boolean} true si todos los campos son válidos.
 */
function validarPaso(numero) {

    // Buscamos el fieldset correspondiente al paso recibido.
    //
    // Si numero vale 1, el selector será [data-paso="1"].
    // Si numero vale 2, el selector será [data-paso="2"].
    const paso = form.querySelector(`[data-paso="${numero}"]`);

    // Seleccionamos únicamente los controles del paso indicado.
    // No queremos validar todavía los campos de los demás pasos.
    const campos = paso.querySelectorAll(
        "input, select, textarea"
    );

    // Inicialmente suponemos que todos los campos son correctos.
    // Cambiaremos esta variable a false si encontramos algún error.
    let correcto = true;

    // Almacenaremos una referencia al primer campo incorrecto.
    // null indica que todavía no hemos encontrado ningún error.
    let primerError = null;

    // Recorremos todos los controles del paso.
    campos.forEach(function (campo) {

        // willValidate indica si el control participa
        // en el sistema de validación nativa del navegador.
        //
        // Por ejemplo, un campo deshabilitado mediante disabled
        // no participa en la validación.
        if (!campo.willValidate) {

            // Terminamos esta ejecución del callback de forEach.
            // El recorrido continúa con el siguiente campo.
            return;

        }

        // Validamos el campo y mostramos su posible error.
        // pintarError devuelve true o false.
        const valido = pintarError(campo);

        // Si el campo no es válido...
        if (!valido) {

            // Indicamos que el paso contiene algún error.
            correcto = false;

            // Guardamos únicamente el primer campo incorrecto.
            // Los siguientes errores no sobrescribirán esta variable.
            if (primerError === null) {

                primerError = campo;

            }

        }

        // Continuamos recorriendo los demás campos para mostrar
        // todos los errores, no solamente el primero.

    });

    // Comprobamos si existe algún error y si el paso está visible.
    // No podemos establecer el foco sobre un campo oculto.
    if (primerError !== null && !paso.hidden) {

        // Situamos el foco sobre el primer campo con errores.
        // Así facilitamos que el usuario comience a corregirlos.
        primerError.focus();

    }

    // Devolvemos el resultado global de la validación.
    //
    // true  -> todos los controles son válidos.
    // false -> al menos un control contiene errores.
    return correcto;

}


// ============================================================
// BLOQUE 3 · EVENTOS: BLUR, INPUT, CHANGE, SUBMIT
// ============================================================

// Los eventos de los controles se registran en la parte final
// del archivo, una vez declaradas las funciones de validación.


// ============================================================
// BLOQUE 4 · EXPRESIONES REGULARES Y COHERENCIA
// ============================================================

/**
 * Aplica restricciones de validación adicionales a las
 * establecidas mediante los atributos del HTML.
 *
 * Utiliza expresiones regulares, compara valores entre campos
 * y delega la validación de archivos en una función específica.
 *
 * @param {HTMLElement} campo - Control que queremos validar.
 */
function validarPersonalizado(campo) {

    // Eliminamos cualquier mensaje de error personalizado anterior.
    //
    // Es importante realizar esta operación antes de volver a validar,
    // ya que el usuario podría haber corregido el error.
    //
    // Una cadena vacía indica que no existe un error personalizado.
    campo.setCustomValidity("");

    // Recuperamos el valor del campo eliminando los espacios
    // en blanco situados al principio y al final.
    //
    // trim() no modifica directamente el valor del input.
    // Devuelve una nueva cadena de texto.
    const valor = campo.value.trim();

    // --------------------------------------------------------
    // VALIDACIÓN DEL ARCHIVO
    // --------------------------------------------------------

    // Comprobamos si el campo corresponde al archivo adjunto.
    if (campo.name === "foto") {

        // Delegamos la validación en una función específica.
        validarArchivo(campo);

        // Terminamos la ejecución porque el archivo no necesita
        // ninguna de las validaciones de texto posteriores.
        return;

    }

    // --------------------------------------------------------
    // VALIDACIÓN DEL TELÉFONO
    // --------------------------------------------------------

    if (campo.name === "telefono") {

        // Comprobamos que el usuario ha introducido algún contenido.
        //
        // El método test() de una expresión regular devuelve:
        // true  -> el valor cumple el patrón.
        // false -> el valor no cumple el patrón.
        //
        // El operador ! invierte el resultado de test().
        if (valor !== "" && !PATRON_TELEFONO.test(valor)) {

            // Establecemos un mensaje de error personalizado.
            // El campo pasará a tener validity.customError = true.
            campo.setCustomValidity(
                "Introduce un formato de teléfono válido"
            );

        }

    }

    // --------------------------------------------------------
    // VALIDACIÓN DEL CÓDIGO POSTAL
    // --------------------------------------------------------

    if (campo.name === "cp") {

        // Comprobamos que el código postal está formado
        // exactamente por cinco cifras.
        if (valor !== "" && !PATRON_CP.test(valor)) {

            campo.setCustomValidity(
                "Introduce un formato de código postal válido"
            );

        }

    }

    // --------------------------------------------------------
    // VALIDACIÓN DEL CORREO ELECTRÓNICO
    // --------------------------------------------------------

    if (campo.name === "correo") {

        // Aplicamos una expresión regular adicional a la
        // validación nativa del input de tipo email.
        if (valor !== "" && !PATRON_CORREO.test(valor)) {

            campo.setCustomValidity(
                "Introduce un correo válido"
            );

        }

    }

    // --------------------------------------------------------
    // VALIDACIÓN DE LA CONFIRMACIÓN DE CONTRASEÑA
    // --------------------------------------------------------

    if (campo.name === "clave2") {

        // form.elements permite acceder a los controles
        // del formulario mediante su atributo name.
        //
        // Recuperamos el valor de la contraseña original.
        const claveOriginal = form.elements.clave.value;

        // Comprobamos que la confirmación no está vacía
        // y que su contenido coincide con la contraseña original.
        //
        // Utilizamos el valor original sin trim(), ya que
        // los espacios pueden formar parte de una contraseña.
        if (
            campo.value !== "" &&
            campo.value !== claveOriginal
        ) {

            campo.setCustomValidity(
                "Las contraseñas no coinciden"
            );

        }

    }

}


// ------------------------------------------------------------
// VALIDACIÓN AL MODIFICAR LA CONTRASEÑA ORIGINAL
// ------------------------------------------------------------

// Registramos el evento input sobre la contraseña original.
//
// Si el usuario modifica la contraseña después de haberla
// confirmado, debemos volver a comprobar la confirmación.
form.elements.clave.addEventListener("input", function () {

    // Recuperamos el campo de confirmación de contraseña.
    const claveRepetida = form.elements.clave2;

    // Solo realizamos la comprobación si el usuario ya ha
    // introducido algún contenido en la confirmación.
    if (claveRepetida.value !== "") {

        // Volvemos a validar y mostrar el posible error.
        pintarError(claveRepetida);

    }

});


// ============================================================
// BLOQUE 5 · CAMPOS DEPENDIENTES, RADIO, CHECKBOX Y ARCHIVOS
// ============================================================

/**
 * Actualiza las opciones del desplegable de municipios
 * en función de la provincia seleccionada.
 */
function actualizarMunicipios() {

    // Obtenemos los desplegables del formulario.
    const provincia = form.elements.provincia;
    const municipio = form.elements.municipio;

    // Recuperamos el valor de la provincia seleccionada.
    const seleccion = provincia.value;

    // Eliminamos todas las opciones anteriores del municipio.
    municipio.replaceChildren();

    // Eliminamos cualquier error personalizado anterior.
    municipio.setCustomValidity("");

    // Eliminamos el atributo que indica un error de validación.
    municipio.removeAttribute("aria-invalid");

    // Limpiamos el mensaje de error mostrado en el HTML.
    document.getElementById("municipio-error").textContent = "";

    // Comprobamos si el usuario ha seleccionado una provincia.
    if (seleccion === "") {

        // Añadimos una opción informativa con valor vacío.
        municipio.add(
            new Option("Elige primero la provincia", "")
        );

        // Deshabilitamos el desplegable de municipios.
        municipio.disabled = true;

        // Terminamos la ejecución de la función.
        return;

    }

    // Añadimos una opción inicial sin valor.
    municipio.add(
        new Option("Selecciona un municipio", "")
    );

    // Recuperamos el array de municipios de la provincia.
    // Si no existe, utilizamos un array vacío.
    const lista = MUNICIPIOS[seleccion] || [];

    // Recorremos todos los municipios de la provincia.
    lista.forEach(function (nombre) {

        // Creamos una opción con su texto visible y su valor.
        const opcion = new Option(nombre, nombre);

        // Añadimos la opción al desplegable.
        municipio.add(opcion);

    });

    // Habilitamos el desplegable de municipios.
    municipio.disabled = false;

}


// ============================================================
// BLOQUE 6 · FORMDATA Y SIMULACIÓN DE ENVÍO ASÍNCRONO
// ============================================================

/**
 * Genera un resumen con los datos introducidos por el usuario
 * antes de realizar el envío definitivo de la inscripción.
 *
 * Las contraseñas no se incluyen en el resumen.
 */
function mostrarRevision() {

    // Recopilamos los datos del formulario mediante FormData.
    //
    // FormData permite acceder a los valores de los controles
    // mediante sus atributos name.
    const datos = new FormData(form);

    // Recuperamos el elemento select del curso.
    //
    // form.elements.curso devuelve el elemento HTML completo,
    // no solamente el valor de la opción seleccionada.
    const curso = form.elements.curso;

    // Obtenemos el texto visible de la opción seleccionada.
    //
    // selectedOptions devuelve una colección con las opciones
    // que se encuentran seleccionadas.
    //
    // [0] permite acceder a la primera opción seleccionada.
    // textContent recupera el texto visible de dicha opción.
    // trim() elimina los espacios exteriores.
    const nombreCurso =
        curso.selectedOptions[0].textContent.trim();

    // Recuperamos el elemento select de la modalidad.
    const modalidad = form.elements.modalidad;

    // Obtenemos el texto visible de la modalidad seleccionada.
    const nombreModalidad =
        modalidad.selectedOptions[0].textContent.trim();

    // Recuperamos el elemento select de la provincia.
    const provincia = form.elements.provincia;

    // Obtenemos el texto visible de la provincia seleccionada.
    const nombreProvincia =
        provincia.selectedOptions[0].textContent.trim();

    // Recuperamos el archivo seleccionado por el usuario.
    //
    // files contiene una colección de archivos seleccionados.
    // Accedemos al primero mediante el índice 0.
    //
    // Si no existe ningún archivo, obtendremos undefined.
    const archivo = form.elements.foto.files[0];

    // Construimos un array con las diferentes líneas del resumen.
    //
    // Utilizamos template literals para incorporar variables
    // y expresiones dentro de las cadenas de texto.
    //
    // datos.get() permite recuperar el valor de un campo
    // mediante su nombre.
    const resumen = [

        `Nombre: ${datos.get("nombre")}`,

        `Correo: ${datos.get("correo")}`,

        `Edad: ${datos.get("edad")}`,

        `Teléfono: ${datos.get("telefono")}`,

        // Utilizamos el texto visible de los select
        // en lugar del valor interno de sus opciones.
        `Curso: ${nombreCurso}`,

        `Modalidad: ${nombreModalidad}`,

        `Provincia: ${nombreProvincia}`,

        `Municipio: ${datos.get("municipio")}`,

        `CP: ${datos.get("cp")}`,

        `Fecha inicio: ${datos.get("inicio")}`,

        // Utilizamos un operador ternario para mostrar
        // un texto diferente según el turno seleccionado.
        `Turno: ${
            datos.get("turno") === "manana"
                ? "Mañana"
                : "Tarde"
        }`,

        // Si existe un archivo, mostramos su nombre.
        // En caso contrario, mostramos un texto alternativo.
        `Documento: ${
            archivo ? archivo.name : "Sin documento"
        }`,

        // has() comprueba si existe una entrada con ese nombre.
        //
        // Los checkbox desmarcados no se incluyen normalmente
        // en el objeto FormData.
        `Condiciones aceptadas: ${
            datos.has("acepta") ? "Sí" : "No"
        }`,

        `Recibir novedades: ${
            datos.has("novedades") ? "Sí" : "No"
        }`,

        // El operador || permite utilizar un texto alternativo
        // cuando el contenido de observaciones está vacío.
        `Observaciones: ${
            datos.get("comentarios") || "Sin comentarios"
        }`

    ];

    // join() convierte el array en una cadena de texto.
    //
    // Utilizamos "\n" como separador para introducir
    // un salto de línea entre los elementos del array.
    //
    // textContent incorpora el resultado como texto,
    // sin interpretarlo como código HTML.
    revision.textContent = resumen.join("\n");

}


/**
 * Simula una petición a un servidor mediante una promesa.
 *
 * Después de aproximadamente dos segundos, devuelve
 * una respuesta satisfactoria o rechaza la operación.
 *
 * @param {FormData} datos - Datos de la inscripción.
 * @returns {Promise} Promesa con el resultado de la operación.
 */
function simularServidor(datos) {

    // Creamos una nueva promesa.
    //
    // Una promesa representa el resultado futuro
    // de una operación que puede tardar en completarse.
    //
    // El constructor recibe una función con dos parámetros:
    //
    // resolve -> permite resolver la promesa correctamente.
    // reject  -> permite rechazar la promesa cuando hay un error.
    return new Promise(function (resolve, reject) {

        // setTimeout() permite programar la ejecución
        // de una función después de un tiempo determinado.
        //
        // El tiempo se expresa en milisegundos.
        // 2000 milisegundos equivalen a 2 segundos.
        setTimeout(function () {

            // Recuperamos el correo electrónico del FormData.
            const correo = datos.get("correo");

            // Simulamos que un correo concreto ya se encuentra
            // registrado en el sistema.
            //
            // Esto nos permite reproducir un error de forma
            // controlada durante las pruebas de la aplicación.
            if (correo === "duplicado@correo.es") {

                // Rechazamos la promesa mediante reject().
                //
                // new Error() crea un objeto que representa
                // una excepción y contiene un mensaje descriptivo.
                reject(
                    new Error("El correo ya está registrado")
                );

                // Terminamos la ejecución del callback.
                // Así evitamos ejecutar el resolve posterior.
                return;

            }

            // Si no se ha producido ningún error,
            // resolvemos la promesa mediante resolve().
            //
            // En este caso devolvemos un objeto JavaScript
            // con información sobre el resultado.
            resolve({

                correcto: true,

                mensaje: "Inscripción con éxito"

            });

        }, 2000);

    });

}


/**
 * Simula una segunda operación asíncrona.
 *
 * Esta función permite practicar el funcionamiento
 * de las promesas mediante el método then().
 *
 * @returns {Promise} Promesa que se resuelve con una cadena.
 */
function simularServidor2() {

    // Creamos una promesa que devolverá un mensaje de texto.
    return new Promise(function (resolve, reject) {

        // Simulamos un tiempo de espera de dos segundos.
        setTimeout(function () {

            // Resolvemos la promesa proporcionando
            // directamente una cadena de texto.
            //
            // A diferencia de simularServidor(), esta función
            // no devuelve un objeto ni contempla un rechazo.
            resolve("Inscripción realizada");

        }, 2000);

    });

}


/**
 * Ejemplo de envío utilizando el método then().
 *
 * Permite comparar el tratamiento de promesas mediante
 * funciones callback con la utilización de async y await.
 */
async function enviarSolicitud2() {

    // Mostramos un mensaje mientras esperamos el resultado.
    estado.textContent = "Enviando solicitud...";

    // Llamamos a una función que devuelve una promesa.
    //
    // then() recibe una función que se ejecutará cuando
    // la promesa se resuelva correctamente.
    //
    // El parámetro respuesta contiene el valor que hemos
    // proporcionado anteriormente mediante resolve().
    simularServidor2().then(function (respuesta) {

        // Mostramos el resultado recibido.
        estado.textContent = respuesta;

    });

    // Las instrucciones que se escribiesen después de then()
    // podrían ejecutarse antes de recibir la respuesta.
    //
    // En este ejemplo no necesitamos utilizar await,
    // puesto que gestionamos el resultado mediante then().

}


/**
 * Realiza el envío asíncrono de la inscripción.
 *
 * Gestiona los estados de espera, éxito y error,
 * evitando que se produzcan varios envíos simultáneos.
 *
 * Utiliza async, await, try, catch y finally.
 */
async function enviarSolicitud() {

    // Comprobamos si el botón de envío está deshabilitado.
    //
    // Si está deshabilitado, consideramos que ya existe
    // una operación de envío en curso.
    if (btnEnviar.disabled) {

        // Terminamos la función para evitar otro envío.
        return;

    }

    // Recopilamos los datos actuales del formulario.
    const datos = new FormData(form);

    // Eliminamos la confirmación de contraseña del FormData.
    //
    // La confirmación se utiliza para validar el formulario,
    // pero no es necesario incluirla en los datos del envío.
    //
    // delete() elimina la entrada del objeto FormData,
    // no modifica directamente el campo del formulario.
    datos.delete("clave2");

    // Deshabilitamos el botón de envío para evitar
    // que el usuario realice varias solicitudes simultáneas.
    btnEnviar.disabled = true;

    // Deshabilitamos el botón Anterior para evitar
    // que se modifiquen los datos durante la operación.
    btnAnterior.disabled = true;

    // Informamos al usuario de que el envío está en curso.
    estado.textContent = "Enviando solicitud ...";

    // El bloque try contiene las instrucciones que pueden
    // provocar una excepción durante su ejecución.
    try {

        // Llamamos a la función que simula el servidor.
        //
        // await suspende temporalmente la ejecución de
        // esta función asíncrona hasta que la promesa
        // se resuelve o se rechaza.
        //
        // Durante la espera, el navegador puede continuar
        // atendiendo otros eventos y operaciones.
        //
        // Si la promesa se resuelve, su resultado se
        // almacena directamente en la variable respuesta.
        const respuesta = await simularServidor(datos);

        // La respuesta es un objeto JavaScript.
        //
        // Accedemos a su propiedad mensaje para mostrar
        // el resultado satisfactorio de la operación.
        estado.textContent = respuesta.mensaje;

    } catch (error) {

        // El bloque catch se ejecuta cuando se produce
        // una excepción dentro del bloque try.
        //
        // También se ejecutará si la promesa que estamos
        // esperando mediante await es rechazada.
        //
        // El parámetro error contiene el objeto Error
        // que hemos recibido.
        //
        // error.message permite recuperar su mensaje.
        estado.textContent = `Error: ${error.message}`;

    } finally {

        // El bloque finally se ejecuta tanto si la operación
        // termina correctamente como si se produce un error.
        //
        // Lo utilizamos para realizar operaciones de limpieza
        // y restaurar el estado de la interfaz.

        // Habilitamos nuevamente el botón de envío.
        btnEnviar.disabled = false;

        // Permitimos volver a los pasos anteriores.
        btnAnterior.disabled = false;

    }

}


// ============================================================
// BLOQUE 7 · PERSISTENCIA Y PREFERENCIAS
// ============================================================

// TODO 10: guardar y restaurar un borrador sin contraseñas
// ni archivos adjuntos.


/**
 * Construye un objeto JavaScript con los datos que queremos
 * conservar como borrador de la inscripción.
 *
 * No es necesario que el formulario esté completo o sea válido
 * para poder guardar un borrador.
 *
 * @returns {Object} Objeto con los datos del borrador.
 */
function obtenerBorrador() {

    // Creamos un objeto JavaScript.
    //
    // Cada propiedad del objeto contiene el valor actual
    // de un campo del formulario.
    //
    // form.elements permite acceder a los controles
    // mediante su atributo name.
    //
    // value permite recuperar el contenido de cada control.
    const borrador = {

        nombre: form.elements.nombre.value,

        correo: form.elements.correo.value,

        telefono: form.elements.telefono.value

    };

    // Devolvemos el objeto para que pueda ser utilizado
    // por otras funciones de la aplicación.
    //
    // En este punto todavía no hemos guardado ningún dato
    // en el almacenamiento del navegador.
    return borrador;

}


/**
 * Guarda los datos del borrador en el almacenamiento local
 * del navegador mediante localStorage.
 *
 * Los datos permanecen almacenados aunque el usuario
 * recargue la página o cierre el navegador.
 */
function guardarBorrador() {

    // Llamamos a obtenerBorrador() para recuperar
    // un objeto con los datos actuales del formulario.
    const borrador = obtenerBorrador();

    // Utilizamos try y catch porque el almacenamiento
    // de datos puede provocar excepciones.
    try {

        // localStorage almacena cadenas de texto.
        //
        // No podemos almacenar directamente un objeto
        // conservando su estructura JavaScript.
        //
        // JSON.stringify() convierte el objeto borrador
        // en una cadena de texto con formato JSON.
        const texto = JSON.stringify(borrador);

        // Guardamos la cadena JSON en localStorage.
        //
        // setItem() recibe dos parámetros:
        //
        // 1. La clave que identifica el dato almacenado.
        // 2. El valor que queremos almacenar.
        //
        // Si ya existe un dato con esa misma clave,
        // su contenido será sustituido por el nuevo valor.
        localStorage.setItem(CLAVE_BORRADOR, texto);

        // Mostramos un mensaje de confirmación al usuario.
        almacenamiento.textContent =
            "Borrador guardado correctamente";

    } catch (error) {

        // Este bloque se ejecutará si se produce algún error
        // al convertir o almacenar los datos.
        //
        // Por ejemplo, si el navegador restringe el acceso
        // a localStorage o se supera su capacidad disponible.
        almacenamiento.textContent =
            "No se ha podido guardar el borrador";

    }

}


// Registramos el evento click del botón Guardar borrador.
//
// Pasamos guardarBorrador sin paréntesis porque queremos
// proporcionar una referencia a la función.
//
// El navegador ejecutará la función cuando el usuario
// pulse el botón.
btnGuardar.addEventListener("click", guardarBorrador);


// TODO: implementar la recuperación del borrador mediante
// localStorage.getItem() y JSON.parse().

// TODO: implementar la eliminación del borrador mediante
// localStorage.removeItem().

// TODO 11: crear y borrar una cookie de preferencia de tema.


// ============================================================
// BLOQUE 8 · ACCESIBILIDAD Y PRUEBAS
// ============================================================

// TODO 12: resumen enlazado de errores y gestión de foco.

// Comprobar:
// - Campos vacíos.
// - Valores límite.
// - Navegación mediante teclado.
// - Formatos incorrectos.
// - Doble envío del formulario.


// ============================================================
// EVENTO CLICK DEL BOTÓN SIGUIENTE
// ============================================================

// Registramos una función que se ejecutará cada vez
// que el usuario pulse el botón Siguiente.
btnSiguiente.addEventListener("click", function () {

    // Validamos todos los campos del paso actual.
    // La función devuelve un valor booleano.
    const valido = validarPaso(pasoActual);

    // Si el paso contiene algún error...
    if (!valido) {

        // Terminamos la ejecución del evento.
        // El usuario permanece en el mismo paso.
        return;

    }

    // Comprobamos que todavía no estamos en el último paso.
    if (pasoActual < 3) {

        // Incrementamos el número del paso actual en una unidad.
        pasoActual++;

        // Actualizamos la interfaz para mostrar el nuevo paso.
        mostrarPaso();

    }

    // Comprobamos si hemos llegado al paso de revisión.
    if (pasoActual === 3) {

        // Generamos el resumen con los datos actuales.
        //
        // La función se ejecutará cada vez que lleguemos
        // al tercer paso, por lo que el resumen se actualizará
        // si el usuario modifica algún dato anteriormente.
        mostrarRevision();

    }

});


// ============================================================
// EVENTO CLICK DEL BOTÓN ANTERIOR
// ============================================================

// Registramos el evento que permite retroceder un paso.
btnAnterior.addEventListener("click", function () {

    // Comprobamos que no estamos en el primer paso.
    // Así evitamos que pasoActual pueda llegar a valer 0.
    if (pasoActual > 1) {

        // Restamos una unidad al número del paso actual.
        pasoActual--;

        // Actualizamos la interfaz para mostrar el paso anterior.
        mostrarPaso();

    }

    // No validamos los campos al retroceder.
    // El usuario puede volver atrás aunque existan errores.

});


// ============================================================
// REGISTRO DE EVENTOS EN LOS CONTROLES DEL FORMULARIO
// ============================================================

// Seleccionamos todos los input, select y textarea del formulario.
const controles = form.querySelectorAll(
    "input, select, textarea"
);

// Recorremos los controles para registrar los mismos eventos
// en cada uno de ellos, evitando repetir código.
controles.forEach(function (campo) {

    // --------------------------------------------------------
    // EVENTO FOCUS
    // --------------------------------------------------------

    // Se ejecuta cuando el campo recibe el foco.
    // Por ejemplo, al hacer clic sobre él o acceder mediante Tab.
    campo.addEventListener("focus", function () {

        // Mostramos en consola el nombre del campo seleccionado.
        console.log("FOCUS: ", campo.name);

    });


    // --------------------------------------------------------
    // EVENTO BLUR
    // --------------------------------------------------------

    // Se ejecuta cuando el campo pierde el foco.
    // Por ejemplo, cuando el usuario pasa al siguiente campo.
    campo.addEventListener("blur", function () {

        // Mostramos en consola qué campo ha perdido el foco.
        console.log("BLUR: ", campo.name);

        // Validamos el campo cuando el usuario termina
        // de interactuar con él y mostramos sus posibles errores.
        pintarError(campo);

    });


    // --------------------------------------------------------
    // EVENTO CHANGE
    // --------------------------------------------------------

    // Se ejecuta cuando el usuario confirma un cambio de valor.
    //
    // En un select, se produce al seleccionar otra opción.
    // En un checkbox, al marcarlo o desmarcarlo.
    // En un campo de texto, normalmente al perder el foco
    // después de haber modificado su contenido.
    campo.addEventListener("change", function () {

        // Comprobamos si el control corresponde al archivo.
        if (campo.name === "foto") {

            // Validamos el archivo cuando el usuario
            // selecciona o cambia un documento.
            //
            // pintarError() llamará a validarPersonalizado(),
            // que a su vez llamará a validarArchivo().
            pintarError(campo);

        }

        // Comprobamos si el control es un checkbox.
        if (campo.type === "checkbox") {

            // Validamos el campo inmediatamente después
            // de marcarlo o desmarcarlo.
            pintarError(campo);

        }

        // Comprobamos si el control pertenece al grupo turno.
        if (campo.name === "turno") {

            // Validamos conjuntamente todos los botones radio
            // que pertenecen al grupo de selección.
            validarTurno();

        }

        // Comprobamos si ha cambiado la provincia seleccionada.
        if (campo.name === "provincia") {

            // Reconstruimos las opciones del desplegable
            // de municipios en función de la nueva provincia.
            actualizarMunicipios();

        }

    });


    // --------------------------------------------------------
    // EVENTO INPUT
    // --------------------------------------------------------

    // Se ejecuta cuando el usuario modifica el valor del control.
    // En un campo de texto, normalmente con cada modificación,
    // como escribir, borrar o pegar contenido.
    campo.addEventListener("input", function () {

        // Consultamos el atributo aria-invalid.
        //
        // getAttribute devuelve una cadena de texto o null.
        // Comparamos su resultado con la cadena "true".
        //
        // tieneError será true si el campo estaba marcado
        // anteriormente como incorrecto.
        const tieneError =
            campo.getAttribute("aria-invalid") === "true";

        // Solo volvemos a validar mientras el campo tenga errores.
        if (tieneError) {

            // Comprobamos si el usuario ha corregido el problema.
            // Si el valor ya es válido, desaparecerá el mensaje
            // y aria-invalid pasará a ser "false".
            pintarError(campo);

        }

        // De esta forma evitamos mostrar errores continuamente
        // mientras el usuario rellena un campo por primera vez.

    });

});


// ============================================================
// EVENTO SUBMIT DEL FORMULARIO
// ============================================================

// El evento submit se ejecuta cuando se solicita
// el envío del formulario.
form.addEventListener("submit", function (event) {

    // preventDefault() impide el comportamiento predeterminado
    // asociado al evento.
    //
    // En este caso evitamos que el navegador envíe el formulario
    // de manera tradicional y recargue o cambie la página.
    //
    // Gestionaremos el envío mediante JavaScript.
    event.preventDefault();

    // Registramos que se ha solicitado el envío del formulario.
    console.log("se ha solicitado el envío del formulario");

    // Comprobamos dos condiciones:
    //
    // 1. Que el usuario se encuentra en el tercer paso.
    // 2. Que no existe otro envío en curso.
    //
    // El operador || indica que basta con que una de las
    // condiciones sea verdadera para ejecutar el return.
    if (pasoActual !== 3 || btnEnviar.disabled) {

        // Terminamos la ejecución del evento.
        return;

    }

    // Iniciamos el proceso de envío asíncrono.
    //
    // La función enviarSolicitud() se encargará de recopilar
    // los datos, gestionar la promesa y mostrar el resultado.
    enviarSolicitud();

});


// ============================================================
// VALIDACIÓN DEL GRUPO DE BOTONES RADIO
// ============================================================

/**
 * Comprueba si el usuario ha seleccionado alguna opción
 * del grupo de botones radio correspondiente al turno.
 *
 * Todos los botones radio del grupo comparten el mismo name.
 *
 * @returns {boolean} true si existe un turno seleccionado.
 */
function validarTurno() {

    // Seleccionamos todos los botones radio del formulario
    // cuyo atributo name es "turno".
    //
    // querySelectorAll() devuelve una colección de elementos.
    const radios = form.querySelectorAll(
        'input[name="turno"]'
    );

    // Buscamos únicamente el botón radio seleccionado.
    //
    // La pseudoclase :checked permite seleccionar controles
    // que se encuentran marcados.
    //
    // querySelector() devuelve el primer elemento que cumple
    // el selector o null si no encuentra ninguno.
    const seleccionado = form.querySelector(
        'input[name="turno"]:checked'
    );

    // Recuperamos el contenedor HTML donde mostraremos
    // el mensaje de error correspondiente al grupo.
    const error = document.getElementById("turno-error");

    // Comprobamos si existe algún botón radio seleccionado.
    //
    // true  -> existe una opción seleccionada.
    // false -> no existe ninguna opción seleccionada.
    const valido = seleccionado != null;

    // Comprobamos el resultado de la validación.
    if (valido) {

        // Si existe una opción seleccionada,
        // eliminamos el mensaje de error.
        error.textContent = "";

    } else {

        // Si no existe ninguna opción seleccionada,
        // mostramos el mensaje correspondiente.
        error.textContent = "Selecciona un turno";

    }

    // Recorremos todos los botones radio del grupo.
    radios.forEach(function (radio) {

        // Actualizamos el atributo aria-invalid de cada radio.
        //
        // El operador ! invierte el valor de valido:
        //
        // Si valido es true, !valido será false.
        // Si valido es false, !valido será true.
        //
        // String() convierte el booleano en una cadena
        // de texto: "true" o "false".
        radio.setAttribute(
            "aria-invalid",
            String(!valido)
        );

    });

    // Devolvemos el resultado de la validación del grupo.
    return valido;

}


// ============================================================
// VALIDACIÓN DEL ARCHIVO ADJUNTO
// ============================================================

/**
 * Comprueba que el archivo seleccionado cumple las restricciones
 * de tamaño y tipo MIME establecidas por la aplicación.
 *
 * También muestra información sobre su nombre y tamaño.
 *
 * @param {HTMLInputElement} campo - Input de tipo file.
 */
function validarArchivo(campo) {

    // La propiedad files contiene una colección
    // con los archivos seleccionados por el usuario.
    //
    // Accedemos al primer archivo mediante el índice 0.
    //
    // Si no se ha seleccionado ningún archivo,
    // obtendremos undefined.
    const archivo = campo.files[0];

    // Recuperamos el elemento HTML donde mostraremos
    // la información del archivo seleccionado.
    const info = document.getElementById("archivo-info");

    // Eliminamos cualquier error personalizado anterior.
    //
    // Esto permite volver a comprobar el archivo si el usuario
    // sustituye un documento incorrecto por otro válido.
    campo.setCustomValidity("");

    // Comprobamos si no existe ningún archivo seleccionado.
    //
    // El operador ! convierte el valor en booleano
    // e invierte su resultado.
    if (!archivo) {

        // Como el archivo es opcional, eliminamos
        // la información mostrada anteriormente.
        info.textContent = "";

        // Terminamos la ejecución de la función.
        return;

    }

    // --------------------------------------------------------
    // VALIDACIÓN DEL TAMAÑO
    // --------------------------------------------------------

    // La propiedad size del objeto File devuelve
    // el tamaño del archivo expresado en bytes.
    //
    // Comparamos este valor con la constante MAX_ARCHIVO,
    // que representa un tamaño máximo de 2 MB.
    if (archivo.size > MAX_ARCHIVO) {

        // Si supera el tamaño máximo permitido,
        // establecemos un error personalizado.
        campo.setCustomValidity(
            "El archivo no puede superar los 2 MB"
        );

    // --------------------------------------------------------
    // VALIDACIÓN DEL TIPO MIME
    // --------------------------------------------------------

    // La propiedad type del objeto File contiene
    // el tipo MIME del archivo, cuando está disponible.
    //
    // El método includes() comprueba si un array
    // contiene un determinado valor.
    //
    // Devuelve true si lo encuentra y false si no lo encuentra.
    //
    // El operador ! permite comprobar si el tipo del archivo
    // no está incluido entre los tipos admitidos.
    } else if (!TIPOS_ARCHIVO.includes(archivo.type)) {

        // Si el tipo MIME no está permitido,
        // establecemos un mensaje de error personalizado.
        campo.setCustomValidity(
            "Solo se admite jpg, png o pdf"
        );

    }

    // --------------------------------------------------------
    // INFORMACIÓN DEL ARCHIVO
    // --------------------------------------------------------

    // Convertimos el tamaño del archivo de bytes a KiB.
    //
    // Un KiB equivale a 1024 bytes.
    //
    // toFixed(2) devuelve una cadena de texto que representa
    // el número redondeado a dos cifras decimales.
    const tama = (archivo.size / 1024).toFixed(2);

    // La propiedad name del objeto File contiene
    // el nombre del archivo seleccionado.
    //
    // Utilizamos un template literal para mostrar
    // conjuntamente su nombre y su tamaño.
    info.textContent = `${archivo.name} - ${tama} KB`;

}