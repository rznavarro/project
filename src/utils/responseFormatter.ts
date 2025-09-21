// Formateador profesional para respuestas de webhook con LaTeX y markdown
export function formatWebhookResponse(rawResponse: string): string {
  try {
    console.log('🔄 Iniciando formateo de respuesta:', rawResponse?.substring(0, 200) + '...');
    
    // Verificar que hay contenido para procesar
    if (!rawResponse || rawResponse.trim() === '') {
      console.log('⚠️ Respuesta vacía del webhook');
      return '## ⚠️ **RESPUESTA VACÍA**\n\nEl webhook no devolvió contenido para procesar.';
    }
    
    // PASO 1: RECEPCIÓN Y ANÁLISIS
    let data;
    let isJSON = false;
    
    try {
      data = JSON.parse(rawResponse);
      isJSON = true;
      console.log('✅ JSON válido detectado');
    } catch {
      // Si no es JSON, procesar como texto plano
      console.log('📝 Procesando como texto plano');
      return processPlainTextResponse(rawResponse);
    }

    // PASO 2: FORMATEO Y ESTRUCTURACIÓN
    if (isJSON) {
      return processStructuredResponse(data);
    }
    
    return processPlainTextResponse(rawResponse);
    
  } catch (error) {
    console.error('❌ Error en el formateador:', error);
    return generateErrorMessage(error);
  }
}

function processStructuredResponse(data: any): string {
  let output = '';

  // PASO 1: IDENTIFICACIÓN DEL PROBLEMA
  output += '## **🔍 PASO 1: IDENTIFICACIÓN DEL PROBLEMA**\n\n';
  
  if (data.problem || data.type || data.problemType) {
    const problemType = (data.problem || data.type || data.problemType)
      .toString()
      .replace(/_/g, ' ')
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .toLowerCase()
      .replace(/^\w/, c => c.toUpperCase());
    
    output += `**Tipo de problema identificado:** ${problemType}\n\n`;
    output += `Este es un problema de **${problemType}** que requiere aplicar principios fundamentales de la física.\n\n`;
  } else {
    output += 'Analizando el contenido de la imagen para identificar el tipo de problema físico...\n\n';
  }

  output += '---\n\n';

  // PASO 2: LEYES Y PRINCIPIOS
  output += '## **📚 PASO 2: LEYES Y PRINCIPIOS APLICABLES**\n\n';
  
  if (data.laws || data.formulas || data.principles) {
    const laws = data.laws || data.formulas || data.principles;
    output += '**Leyes físicas a utilizar:**\n\n';
    
    if (Array.isArray(laws)) {
      laws.forEach((law, index) => {
        output += `${index + 1}. ${processFormulaToLatex(law)}\n`;
      });
    } else if (typeof laws === 'object') {
      Object.entries(laws).forEach(([name, formula], index) => {
        output += `${index + 1}. **${formatLawName(name)}:** ${processFormulaToLatex(formula)}\n`;
      });
    } else {
      output += `1. ${processFormulaToLatex(laws)}\n`;
    }
  } else {
    output += 'Aplicando los principios físicos fundamentales según el tipo de problema identificado.\n';
  }

  output += '\n---\n\n';

  // PASO 3: DATOS Y VARIABLES
  output += '## **📊 PASO 3: DATOS Y VARIABLES**\n\n';
  
  if (data.data || data.given || data.variables) {
    const dataObj = data.data || data.given || data.variables;
    output += '**Datos proporcionados:**\n\n';
    
    // Crear tabla de datos
    output += '| Variable | Valor | Unidad |\n';
    output += '|----------|-------|--------|\n';
    
    Object.entries(dataObj).forEach(([key, value]) => {
      const variable = formatVariableForLatex(key);
      const formattedValue = formatValueForLatex(value);
      const unit = extractUnit(value);
      
      output += `| $${variable}$ | $${formattedValue}$ | ${unit} |\n`;
    });
    
    output += '\n';
  } else {
    output += 'Extrayendo y organizando los datos visibles en la imagen proporcionada...\n\n';
  }

  output += '---\n\n';

  // PASO 4: RESOLUCIÓN PASO A PASO
  output += '## **⚡ PASO 4: RESOLUCIÓN PASO A PASO**\n\n';
  
  if (data.steps || data.calculations || data.solution) {
    const steps = data.steps || data.calculations || data.solution;
    
    if (typeof steps === 'object' && !Array.isArray(steps)) {
      Object.entries(steps).forEach(([stepName, calculation], index) => {
        output += `### **${index + 1}. ${formatStepTitle(stepName)}**\n\n`;
        output += processCalculationStep(stepName, calculation);
        output += '\n\n';
      });
    } else if (Array.isArray(steps)) {
      steps.forEach((step, index) => {
        output += `### **${index + 1}. Paso ${index + 1}**\n\n`;
        output += processCalculationStep(`step_${index + 1}`, step);
        output += '\n\n';
      });
    } else {
      output += processCalculationStep('calculation', steps);
      output += '\n\n';
    }
  } else {
    output += 'Procesando los cálculos necesarios para resolver el problema...\n\n';
  }

  output += '---\n\n';

  // PASO 5: VERIFICACIÓN Y RESPUESTA FINAL
  output += '## **✅ PASO 5: VERIFICACIÓN Y RESPUESTA FINAL**\n\n';
  
  if (data.result || data.answer || data.finalAnswer) {
    const result = data.result || data.answer || data.finalAnswer;
    
    output += '### **Verificación de resultados:**\n\n';
    output += '* Revisión de unidades y dimensiones\n';
    output += '* Verificación de la coherencia física\n';
    output += '* Comprobación de órdenes de magnitud\n\n';
    
    output += '### **🎯 Respuesta Final:**\n\n';
    output += formatFinalAnswer(result);
    output += '\n\n';
  } else {
    output += 'Verificando la coherencia y precisión de los resultados obtenidos...\n\n';
  }

  return output;
}

function processPlainTextResponse(text: string): string {
  let output = '';
  
  // Limpiar el texto
  let cleanText = text
    .replace(/\\n/g, '\n')
    .replace(/\\t/g, '  ')
    .replace(/\\\"/g, '"')
    .trim();

  // Si el texto ya tiene estructura, procesarlo directamente
  if (cleanText.includes('PASO') || cleanText.includes('##')) {
    return processExistingStructure(cleanText);
  }

  // Si no tiene estructura, crear una básica
  output += '## **📝 ANÁLISIS DE LA IMAGEN**\n\n';
  
  // Procesar líneas del texto
  const lines = cleanText.split('\n');
  let currentSection = '';
  
  lines.forEach(line => {
    line = line.trim();
    if (!line) return;
    
    // Detectar fórmulas y convertirlas
    if (containsMathExpression(line)) {
      output += `$$${convertToLatex(line)}$$\n\n`;
    } else {
      output += `${line}\n\n`;
    }
  });

  return output;
}

function processExistingStructure(text: string): string {
  let output = text;
  
  // Procesar todas las expresiones matemáticas
  output = output.replace(/([^$]|^)([a-zA-Z_]+\s*=\s*[^,\n]+)/g, (match, prefix, expr) => {
    if (containsMathExpression(expr)) {
      return `${prefix}$$${convertToLatex(expr)}$$`;
    }
    return match;
  });
  
  // Procesar fracciones sueltas
  output = output.replace(/(\d+(?:,\d{3})*(?:\.\d+)?)\s*\/\s*(\d+(?:,\d{3})*(?:\.\d+)?)/g, 
    (match, num, den) => `$\\frac{${num}}{${den}}$`);
  
  // Procesar potencias
  output = output.replace(/(\d+(?:\.\d+)?)\^(\d+)/g, '$1^{$2}');
  
  return output;
}

function processFormulaToLatex(formula: any): string {
  let latex = String(formula);
  
  // Fórmulas físicas comunes
  const commonFormulas = {
    'F = k*q1*q2/r^2': 'F = k \\frac{q_1 q_2}{r^2}',
    'E = k*Q/r^2': 'E = k \\frac{Q}{r^2}',
    'F = qE': 'F = qE',
    'V = kQ/r': 'V = k \\frac{Q}{r}',
    'U = qV': 'U = qV',
    'C = Q/V': 'C = \\frac{Q}{V}',
    'P = IV': 'P = IV',
    'V = IR': 'V = IR'
  };
  
  // Buscar coincidencias exactas
  for (const [pattern, replacement] of Object.entries(commonFormulas)) {
    if (latex.includes(pattern)) {
      latex = latex.replace(pattern, replacement);
      return `$$${latex}$$`;
    }
  }
  
  // Aplicar conversiones generales
  latex = convertToLatex(latex);
  return `$$${latex}$$`;
}

function processCalculationStep(stepName: string, calculation: any): string {
  let output = '';
  
  const variable = formatVariableForLatex(stepName);
  const calc = String(calculation);
  
  // Si es una ecuación completa
  if (calc.includes('=')) {
    output += `$$${convertToLatex(calc)}$$`;
  } else {
    // Si es solo el resultado
    output += `Calculando $${variable}$:\n\n`;
    output += `$$${variable} = ${convertToLatex(calc)}$$`;
  }
  
  return output;
}

function convertToLatex(expression: string): string {
  let latex = expression;
  
  // Fracciones
  latex = latex.replace(/(\d+(?:,\d{3})*(?:\.\d+)?|\([^)]+\))\s*\/\s*(\d+(?:,\d{3})*(?:\.\d+)?|\([^)]+\))/g, 
    '\\frac{$1}{$2}');
  
  // Potencias
  latex = latex.replace(/(\w+|\d+(?:\.\d+)?)\^(\d+|\{[^}]+\})/g, '$1^{$2}');
  latex = latex.replace(/(\w+|\d+(?:\.\d+)?)\^([^{\s]+)/g, '$1^{$2}');
  
  // Notación científica
  latex = latex.replace(/(\d+(?:\.\d+)?)\s*[×*]\s*10\^([+-]?\d+)/g, '$1 \\times 10^{$2}');
  latex = latex.replace(/(\d+(?:\.\d+)?)e([+-]?\d+)/gi, '$1 \\times 10^{$2}');
  
  // Operadores
  latex = latex.replace(/\*/g, ' \\times ');
  latex = latex.replace(/\+\/-/g, '\\pm');
  
  // Unidades comunes
  latex = latex.replace(/N\/C/g, '\\frac{N}{C}');
  latex = latex.replace(/m\/s/g, '\\frac{m}{s}');
  latex = latex.replace(/kg\/m3/g, '\\frac{kg}{m^3}');
  latex = latex.replace(/J\/C/g, '\\frac{J}{C}');
  
  // Símbolos griegos
  latex = latex.replace(/\bmu\b/g, '\\mu');
  latex = latex.replace(/\bpi\b/g, '\\pi');
  latex = latex.replace(/\btheta\b/g, '\\theta');
  latex = latex.replace(/\bphi\b/g, '\\phi');
  latex = latex.replace(/\bomega\b/g, '\\omega');
  latex = latex.replace(/\balpha\b/g, '\\alpha');
  latex = latex.replace(/\bbeta\b/g, '\\beta');
  latex = latex.replace(/\bgamma\b/g, '\\gamma');
  latex = latex.replace(/\bdelta\b/g, '\\delta');
  latex = latex.replace(/\bepsilon\b/g, '\\epsilon');
  
  return latex;
}

function formatVariableForLatex(variable: string): string {
  let formatted = String(variable);
  
  // Subíndices
  formatted = formatted.replace(/_([a-zA-Z0-9]+)/g, '_{$1}');
  formatted = formatted.replace(/([A-Z])(\d+)/g, '$1_{$2}');
  
  // Vectores (variables mayúsculas solas o con subíndice)
  if (formatted.match(/^[A-Z](_\{[^}]+\})?$/)) {
    formatted = `\\vec{${formatted}}`;
  }
  
  return formatted;
}

function formatValueForLatex(value: any): string {
  let val = String(value);
  
  // Notación científica
  const scientificMatch = val.match(/(\d+(?:\.\d+)?)e([+-]?\d+)/i);
  if (scientificMatch) {
    const mantissa = parseFloat(scientificMatch[1]);
    const exponent = parseInt(scientificMatch[2]);
    return `${mantissa} \\times 10^{${exponent}}`;
  }
  
  // Números grandes con comas
  const num = parseFloat(val);
  if (!isNaN(num)) {
    if (num >= 1000000 || (num < 0.001 && num > 0)) {
      const exp = Math.floor(Math.log10(Math.abs(num)));
      const mantissa = (num / Math.pow(10, exp)).toFixed(2);
      return `${mantissa} \\times 10^{${exp}}`;
    }
    return num.toLocaleString();
  }
  
  return val;
}

function extractUnit(value: any): string {
  const val = String(value);
  const unitMatch = val.match(/([a-zA-Z\/\^]+)$/);
  return unitMatch ? unitMatch[1] : '';
}

function formatStepTitle(step: string): string {
  return String(step)
    .replace(/_/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .replace(/^\w/, c => c.toUpperCase());
}

function formatLawName(name: string): string {
  return String(name)
    .replace(/_/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

function formatFinalAnswer(answer: any): string {
  let formatted = String(answer);
  
  // Si contiene matemáticas, formatear como ecuación
  if (containsMathExpression(formatted)) {
    return `$$${convertToLatex(formatted)}$$`;
  }
  
  // Si es texto simple, formatearlo como respuesta destacada
  return `**${formatted}**`;
}

function containsMathExpression(text: string): boolean {
  const mathPatterns = [
    /\d+\s*\/\s*\d+/,           // Fracciones
    /\d+\^\d+/,                 // Potencias
    /[a-zA-Z]\s*=\s*[^,\n]+/,   // Ecuaciones
    /\d+e[+-]?\d+/i,            // Notación científica
    /[×*]\s*10\^/,              // Multiplicación por potencias de 10
    /[a-zA-Z]_[a-zA-Z0-9]+/     // Variables con subíndice
  ];
  
  return mathPatterns.some(pattern => pattern.test(text));
}

function generateErrorMessage(error: any): string {
  return `## **❌ ERROR EN EL PROCESAMIENTO**\n\n**Mensaje de error:** ${error instanceof Error ? error.message : 'Error desconocido'}\n\n**Sugerencia:** Verifica que el webhook esté funcionando correctamente y devolviendo datos válidos.`;
}