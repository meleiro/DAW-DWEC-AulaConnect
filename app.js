"use strict";

const MUNICIPIOS = {
    ourense: [
        "Ourense",
        "Allariz",
        "Verín",
        "O Carbilliño"
    ],

    pontevedra: [
        "Vigo",
        "Pontevedra",
        "Redondela",
        "Sanxenxo"
    ]
};

const MAX_ARCHIVO = 2 * 1024 * 1024;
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

// Contenedores donde mostraremos información al usuario.
const resumenErrores = document.getElementById("resumen-errores");
const revision = document.getElementById("revision");
const estado = document.getElementById("estado");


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


    if (campo.name === "turno"){
        return validarTurno();
    }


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

    // Si hemos encontrado algún campo incorrecto...
    if (primerError !== null) {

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

// TODO 6: registrar listeners y utilizar preventDefault() al enviar.


// ============================================================
// BLOQUE 4 · EXPRESIONES REGULARES Y COHERENCIA
// ============================================================

// TODO 7: validar teléfono, CP y coincidencia de contraseñas.

function validarPersonalizado(campo){


    campo.setCustomValidity("");


    const valor = campo.value.trim();

    if (campo.name === "foto"){
        validarArchivo(campo);

        return;
    }

    if (campo.name === "telefono"){
        if(valor !=="" && !PATRON_TELEFONO.test(valor)){
            campo.setCustomValidity("Introduce un formato de teléfono válido");
        }
    }

    if (campo.name === "cp"){
        if(valor !=="" && !PATRON_CP.test(valor)){
            campo.setCustomValidity("Introduce un formato de código pastal válido");
        }
    }

    if (campo.name === "correo"){
        if (valor !== "" &&
            !PATRON_CORREO.test(valor)
        ){
            campo.setCustomValidity("Introduce un correo válido");
        }
    }

    if (campo.name === "clave2"){
        const claveOriginal = form.elements.clave.value;

        if (campo.value !== "" &&
            campo.value !== claveOriginal
        ) {
            campo.setCustomValidity("Las contraseñas no coinciden");
        }
    }

}

form.elements.clave.addEventListener("input", function(){

    const claveRepetida = form.elements.clave2;

    if (claveRepetida.value !== ""){
        pintarError(claveRepetida);
    }
});


// ============================================================
// BLOQUE 5 · CAMPOS DEPENDIENTES, RADIO, CHECKBOX Y ARCHIVOS
// ============================================================

// TODO 8: poblar municipios al cambiar provincia
// y comprobar el archivo.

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

function mostrarRevision() {

    // Recopilamos los datos del formulario.
    const datos = new FormData(form);

    // Recuperamos el elemento select del curso.
    const curso = form.elements.curso;

    // Obtenemos el texto visible de la opción seleccionada.
    const nombreCurso =
        curso.selectedOptions[0].textContent.trim();

    // Recuperamos la modalidad seleccionada.
    const modalidad = form.elements.modalidad;

    const nombreModalidad =
        modalidad.selectedOptions[0].textContent.trim();

    // Recuperamos la provincia seleccionada.
    const provincia = form.elements.provincia;

    const nombreProvincia =
        provincia.selectedOptions[0].textContent.trim();

    // Recuperamos el archivo seleccionado.
    const archivo = form.elements.foto.files[0];

    // Construimos las líneas del resumen.
    const resumen = [

        `Nombre: ${datos.get("nombre")}`,

        `Correo: ${datos.get("correo")}`,

        `Edad: ${datos.get("edad")}`,

        `Teléfono: ${datos.get("telefono")}`,

        `Curso: ${nombreCurso}`,

        `Modalidad: ${nombreModalidad}`,

        `Provincia: ${nombreProvincia}`,

        `Municipio: ${datos.get("municipio")}`,

        `CP: ${datos.get("cp")}`,

        `Fecha inicio: ${datos.get("inicio")}`,

        `Turno: ${
            datos.get("turno") === "manana"
                ? "Mañana"
                : "Tarde"
        }`,

        `Documento: ${
            archivo ? archivo.name : "Sin documento"
        }`,

        `Condiciones aceptadas: ${
            datos.has("acepta") ? "Sí" : "No"
        }`,

        `Recibir novedades: ${
            datos.has("novedades") ? "Sí" : "No"
        }`,

        `Observaciones: ${
            datos.get("comentarios") || "Sin comentarios"
        }`

    ];

    // Unimos los elementos del array con saltos de línea.
    revision.textContent = resumen.join("\n");

}

function simularServidor(datos){

    return new Promise( function (resolve, reject) {

        setTimeout(function() {

            const correo = datos.get("correo");

            if (correo === "duplicado@correo.es"){
                reject (
                    new Error("El correo ya está registrado")
                );
                return;
            }

            resolve({
                correcto: true,
                mensaje: "Inscripción con éxito"
            });
         
        }, 2000);
    });


}

function simularServidor2(){

    return new Promise( function (resolve, reject) {

        setTimeout(function() {

           resolve("Inscripción realizada");
         
        }, 2000);
    });


}

async function enviarSolicitud2() {

    estado.textContent = "Enviando solicitud...";

    simularServidor2().then(function (respuesta){
        estado.textContent  = respuesta;
    });


}

async function enviarSolicitud() {

    // TODO 9: crear FormData, deshabilitar botón,
    // utilizar try/catch/finally y mostrar resultado.

    const datos = new FormData(form);

    datos.delete("clave2");

    estado.textContent = "Enviando solicitud ... ";

    const respuesta = await simularServidor(datos);

    estado.textContent = respuesta.mensaje;




}


// ============================================================
// BLOQUE 7 · PERSISTENCIA Y PREFERENCIAS
// ============================================================

// TODO 10: guardar/restaurar un borrador SIN contraseñas ni archivos.
// TODO 11: crear/borrar una cookie de preferencia de tema.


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

    if (pasoActual === 3){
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


        if (campo.name === "foto"){
            pintarError(campo);
        }

        if (campo.type === "checkbox"){
            pintarError(campo);
        }

   
        if (campo.name === "turno"){
            validarTurno();
        }

        // Más adelante utilizaremos este evento para cargar
        // municipios, validar archivos y gestionar selecciones.
        if (campo.name === "provincia"){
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

    // event es el objeto que contiene información sobre el evento.

    // preventDefault() impide el comportamiento predeterminado
    // del navegador: realizar el envío convencional del formulario.
    //
    // Esto nos permite controlar el envío mediante JavaScript
    // sin que se produzca automáticamente una navegación.
    event.preventDefault();

    // Mostramos un mensaje para comprobar que el evento funciona.
    console.log("se ha solicitado el envío del formulario");


    if (pasoActual !== 3){
        return;
    }

    // Más adelante validaremos todos los pasos y llamaremos
    // a la función asíncrona enviarSolicitud().

    enviarSolicitud();

});

function validarTurno(){

    const radios = form.querySelectorAll(
       'input[name="turno"]' 
    );

    const seleccionado = form.querySelector(
        'input[name="turno"]:checked' 
    );

    const error = document.getElementById("turno-error");

    const valido = seleccionado != null;

    if (valido){
        error.textContent = "";
    } else {
        error.textContent = "Selecciona un turno";
    }

    radios.forEach(function (radio) {
        radio.setAttribute(
           "aria-invalid",
           String(!valido) 
        );
    });

    return valido;


}

function validarArchivo(campo){
    const archivo = campo.files[0];

    const info = document.getElementById("archivo-info");

    campo.setCustomValidity("");

    if (!archivo){
        info.textContent = "";

        return;
    }

    if (archivo.size > MAX_ARCHIVO) {
        campo.setCustomValidity(" El archivo no puede superar los 2 MB");
    } else if (!TIPOS_ARCHIVO.includes(archivo.type)){
        campo.setCustomValidity(" Solo se admite jpg, png o pdf");

    }

    const tama = (archivo.size/1024).toFixed(2);

    info.textContent=`${archivo.name} - ${tama} KB`;

}