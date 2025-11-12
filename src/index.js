import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';
import SweetAlert2 from 'sweetalert2';

document.addEventListener('DOMContentLoaded', () => {
    const Swal = SweetAlert2;
    const selectTipo = document.getElementById('select-tipo');
    const inputExpresion = document.getElementById('input-expresion');
    const btnGenerar = document.getElementById('btn-generar');
    const outputHistorial = document.getElementById('output-historial');
    const outputDesglosado = document.getElementById('output-desglosado');
    const outputResultado = document.getElementById('output-resultado');

    let tempCounter = 1;
    let historial = [];

    // 2. Precedencia de operadores
    function getPrecedence(op) {
        switch (op) {
            case '=': return 1;
            case '+':
            case '-': return 2;
            case '*':
            case '/': return 3;
            default: return 0;
        }
    }

    // 3. Convertidor Infijo a Postfijo (Shunting-yard)
    function infixToPostfix(infix) {
        // --- CORRECCIÓN CLAVE ---
        // Regex mejorada para capturar números decimales, enteros y variables
        const tokens = infix.match(/(\d+\.?\d*|[a-zA-Z]\w*|\(|\)|\=|\+|\-|\*|\/)/g);
        if (!tokens) return null;

        const outputQueue = [];
        const operatorStack = [];

        for (const token of tokens) {
            if (/\d+\.?\d*|[a-zA-Z]\w*/.test(token) && !getPrecedence(token)) { // Operando
                outputQueue.push(token);
            } else if (token === '(') {
                operatorStack.push(token);
            } else if (token === ')') {
                while (operatorStack.length > 0 && operatorStack[operatorStack.length - 1] !== '(') {
                    outputQueue.push(operatorStack.pop());
                }
                if (operatorStack.length === 0) return null; // Error: Paréntesis no coinciden
                operatorStack.pop(); // Descarta el '('
            } else { // Operador
                while (
                    operatorStack.length > 0 &&
                    operatorStack[operatorStack.length - 1] !== '(' &&
                    getPrecedence(operatorStack[operatorStack.length - 1]) >= getPrecedence(token)
                ) {
                    outputQueue.push(operatorStack.pop());
                }
                operatorStack.push(token);
            }
        }

        while (operatorStack.length > 0) {
            if (operatorStack[operatorStack.length - 1] === '(') return null; // Error: Paréntesis no coinciden
            outputQueue.push(operatorStack.pop());
        }
        
        return outputQueue;
    }

    // 4. Generador de Cuádruplos
    function generarCuadruplos(postfix) {
        const stack = [];
        const quadruples = []; // Almacena los objetos

        for (const token of postfix) {
            if (/\d+\.?\d*|[a-zA-Z]\w*/.test(token) && !getPrecedence(token)) {
                stack.push(token);
            } else {
                if (token === '=') {
                    let arg2 = stack.pop(); // Destino (ej: 'a')
                    let arg1 = stack.pop(); // Valor (ej: 't2')
                    quadruples.push({ op: '=', arg1: arg1, arg2: '', res: arg2 });
                } else {
                    let arg2 = stack.pop();
                    let arg1 = stack.pop();
                    const result = `t${tempCounter++}`;
                    quadruples.push({ op: token, arg1: arg1, arg2: arg2, res: result });
                    stack.push(result);
                }
            }
        }

        let html = '<h5>Cuádruplos</h5>';
        html += `<table class="table table-sm table-bordered table-striped">
                    <thead><tr><th>Operador</th><th>Arg1</th><th>Arg2</th><th>Resultado</th></tr></thead>
                    <tbody>
                        ${quadruples.map(q => `
                            <tr><td>${q.op}</td><td>${q.arg1}</td><td>${q.arg2}</td><td>${q.res}</td></tr>`).join('')}
                    </tbody>
                 </table>`;
        
        return { html, quadruples }; // Retorna HTML y la data
    }

    // 5. Generador de Triplos
    function generarTriplos(postfix) {
        const stack = [];
        const triples = [];
        let tripleCounter = 0;

        for (const token of postfix) {
            if (/\d+\.?\d*|[a-zA-Z]\w*/.test(token) && !getPrecedence(token)) {
                stack.push(token);
            } else {
                let arg2 = stack.pop();
                let arg1 = stack.pop();
                let id = `(${tripleCounter})`;

                if (token === '=') {
                    triples.push({ id, op: '=', arg1: arg2, arg2: arg1 });
                } else {
                    triples.push({ id, op: token, arg1: arg1, arg2: arg2 });
                }
                stack.push(id);
                tripleCounter++;
            }
        }

        let html = '<h5>Triplos</h5>';
        html += `<table class="table table-sm table-bordered table-striped">
                    <thead><tr><th>ID</th><th>Operador</th><th>Arg1</th><th>Arg2</th></tr></thead>
                    <tbody>
                        ${triples.map(t => `
                            <tr><td>${t.id}</td><td>${t.op}</td><td>${t.arg1}</td><td>${t.arg2}</td></tr>`).join('')}
                    </tbody>
                 </table>`;
        
        return { html };
    }

    function evaluateQuads(quadruples) {
        const env = {}; // Memoria (environment)
        let lastAssignedVar = '';
        let lastTempVar = ''; // Rastreará el último resultado temporal (ej: t1, t2)

        function getValue(token) {
            if (token === '') return 0;
            if (env[token] !== undefined) return env[token];
            if (!isNaN(parseFloat(token)) && isFinite(token)) {
                return parseFloat(token);
            }
            throw new Error(`Variable '${token}' no tiene valor.`);
        }

        for (const q of quadruples) {
            let val1 = 0;
            let val2 = 0;

            if (q.op !== '=') {
                val1 = getValue(q.arg1);
                val2 = getValue(q.arg2);
            } else {
                val1 = getValue(q.arg1);
            }

            switch (q.op) {
                case '+': env[q.res] = val1 + val2; break;
                case '-': env[q.res] = val1 - val2; break;
                case '*': env[q.res] = val1 * val2; break;
                case '/':
                    if (val2 === 0) throw new Error("División por cero.");
                    env[q.res] = val1 / val2;
                    break;
                case '=':
                    env[q.res] = val1;
                    lastAssignedVar = q.res; // Se encontró una asignación
                    break;
            }

            // Si no fue una asignación, guardamos el temporal
            if (q.op !== '=') {
                lastTempVar = q.res;
            }
        }

        // --- LÓGICA DE RETORNO CORREGIDA ---
        if (lastAssignedVar) {
            // Se usó '=' (ej: a = 3), retornar la variable asignada
            return { varName: lastAssignedVar, value: env[lastAssignedVar] };
        } else if (lastTempVar) {
            // No se usó '=' (ej: 2+2), retornar el último temporal calculado
            return { varName: "Resultado", value: env[lastTempVar] };
        }
        
        // Fallback por si solo se evalúa un número (ej: "5")
        if (quadruples.length === 0 && env.length > 0) {
        return { varName: "Resultado", value: getValue(postfix[0]) };
        }

        return { varName: "Resultado", value: 0 }; // Caso por defecto
    }

    // 7. Actualizador de Historial (UI)
    function actualizarHistorial() {
        outputHistorial.innerHTML = '';
        [...historial].reverse().forEach(item => {
            const p = document.createElement('p');
            p.className = 'card-text';
            p.innerHTML = `<code>${item}</code>`;
            outputHistorial.appendChild(p);
        });
    }

    // 8. Evento Principal del Botón
    // 8. Evento Principal del Botón
    btnGenerar.addEventListener('click', () => {
        const expresion = inputExpresion.value.trim();
        const tipo = selectTipo.value;

        outputDesglosado.innerHTML = '';
        outputResultado.innerHTML = '';
        tempCounter = 1;

        if (!expresion) {
            return Swal.fire({ icon: 'error', title: 'Error', text: 'Por favor, introduce una expresión.' });
        }
        if (tipo === "0") {
            return Swal.fire({ icon: 'error', title: 'Error', text: 'Por favor, selecciona un tipo.' });
        }

        const postfix = infixToPostfix(expresion);
        
        if (!postfix) {
            return Swal.fire({ icon: 'error', title: 'Expresión inválida', text: 'Revisa el formato o los paréntesis.' });
        }

        if (historial[historial.length-1] !== expresion) {
            historial.push(expresion);
            actualizarHistorial();
        }

        let quads = [];
        let htmlCuads = '';
        let htmlTrips = '';

        try {
            // --- LÓGICA DE GENERACIÓN CORREGIDA ---

            // 1. SIEMPRE generar cuádruplos en memoria para poder evaluar
            const data = generarCuadruplos(postfix);
            quads = data.quadruples; // Guardar para evaluar

            // 2. Decidir QUÉ mostrar en la UI según la selección
            if (tipo === '1') { // Solo Triplo
                htmlTrips = generarTriplos(postfix).html;
            } else if (tipo === '2') { // Solo Cuádruplo
                htmlCuads = data.html; // Usar el HTML ya generado
            } else if (tipo === '3') { // Ambos
                htmlTrips = generarTriplos(postfix).html;
                htmlCuads = data.html; // Usar el HTML ya generado
            }

            // 3. Mostrar el HTML
            outputDesglosado.innerHTML = htmlCuads + (htmlTrips ? `<div class="mt-4">${htmlTrips}</div>` : '');

            // 4. Evaluar (Ahora 'quads' siempre existe)
            if (quads.length > 0) {
                const resultado = evaluateQuads(quads); // Usa la nueva lógica
                outputResultado.innerHTML = `<code>${resultado.varName} = ${resultado.value}</code>`;
            
            } else if (postfix.length === 1) {
                // Caso borde: el usuario solo escribió un número (ej: "5")
                outputResultado.innerHTML = `<code>Resultado = ${postfix[0]}</code>`;
            }
            
        } catch (e) {
            outputResultado.innerHTML = `<span class="text-danger">Error al evaluar: ${e.message}</span>`;
            Swal.fire({
                icon: 'warning',
                title: 'Error de Evaluación',
                text: e.message
            });
        }
    });
});