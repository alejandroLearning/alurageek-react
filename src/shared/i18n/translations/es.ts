/**
 * Diccionario español. Es la fuente de verdad de las claves: el diccionario
 * inglés debe cubrirlas todas, así que TypeScript avisa si falta alguna.
 */
export const es = {
  'app.title': 'Challange Alura Geek',

  'common.loading': 'Cargando…',
  'common.loadingProducts': 'Cargando productos',
  'common.retry': 'Reintentar',
  'common.close': 'Cerrar',
  'common.cancel': 'Cancelar',
  'common.accept': 'Aceptar',
  'common.success': '¡Éxito!',
  'common.error': '¡Error!',
  'common.save': 'Guardar',
  'common.saving': 'Guardando…',
  'common.saved': 'Guardado',
  'common.backHome': 'Volver al inicio',
  'common.backCatalog': 'Volver al catálogo',
  'common.email': 'Email',
  'common.password': 'Contraseña',
  'common.role': 'Rol',
  'common.memberSince': 'Miembro desde',

  'header.brandAria': 'AluraGeek, ir al inicio',
  'header.navAria': 'Cuenta',
  'header.cart': 'Carrito',
  'header.cartWithCount': 'Carrito, {count} unidades',
  'header.preferences': 'Ajustes',
  'header.admin': 'Administración',
  'header.users': 'Usuarios',
  'header.logout': 'Salir',
  'header.loggingOut': 'Saliendo…',
  'header.login': 'Ingresar',
  'header.register': 'Crear cuenta',
  'header.accountMenu': 'Menú de la cuenta de {email}',
  'header.myAccount': 'Mi cuenta',

  'footer.credit': 'Desarrollado por Alejandro Corrales M.',

  'catalog.title': 'MIS PRODUCTOS:',
  'catalog.sectionLabel': 'Catálogo de productos',
  'catalog.stockTotal': 'En stock:',
  'catalog.empty': 'No se encontraron elementos.',
  'catalog.connectionError':
    'No se pudo conectar con la API. ¿Está arrancada la API en el puerto 4000?',
  'catalog.searchPlaceholder': 'Buscar...',
  'catalog.searchAria': 'Buscar productos',
  'catalog.paginationAria': 'Paginación de productos',
  'catalog.previousPage': 'Página anterior',
  'catalog.nextPage': 'Página siguiente',
  'catalog.expandImage': 'Ampliar imagen de {name}',
  'catalog.edit': 'Editar',
  'catalog.delete': 'Eliminar',
  'catalog.lightboxAria': 'Imagen de {name}',
  'catalog.closeImage': 'Cerrar imagen ampliada',
  'catalog.stockCard': 'En stock: {count}',
  'catalog.lowStock': 'Quedan pocas unidades',
  'catalog.increaseStock': 'Aumentar el stock de {name}',
  'catalog.decreaseStock': 'Reducir el stock de {name}',
  'lightbox.eyebrow': 'Vista ampliada',
  'lightbox.hint': 'Pulsa Esc o toca fuera para cerrar',

  'home.sectionsAria': 'Secciones de la tienda',
  'home.navFeatured': 'Destacado',
  'home.navCatalog': 'Catálogo',
  'home.navSurprise': 'Sorpresa',
  'home.navTrust': 'Envíos y compras',
  'home.featured': 'Destacado',
  'home.featuredText':
    'Una pieza elegida de la colección. Añádela al carrito y llévate un clásico a casa.',
  'home.viewCatalog': 'Ver catálogo',
  'home.catalogTitle': 'Explora el catálogo',
  'home.catalogText':
    'Busca por nombre, abre la imagen y añade tus favoritos al carrito.',
  'home.results': 'Resultados: {count}',
  'home.asideAria': 'Producto sorpresa y ventajas de compra',
  'home.surpriseTitle': 'Producto sorpresa',
  'home.surpriseText': 'Una recomendación al azar del catálogo.',
  'home.trustTitle': 'Envíos y compras',
  'home.trustPayment': 'Pago seguro con Stripe',
  'home.trustOrders': 'Pedidos con seguimiento',
  'home.trustData': 'Datos protegidos',

  'radio.play': 'Reproducir {station}',
  'radio.pause': 'Pausar {station}',
  'radio.openPanel': 'Ajustes de la radio {station}',
  'radio.panelTitle': 'Radio {station}',
  'radio.ready': 'Lista para sonar',
  'radio.connecting': 'Conectando…',
  'radio.live': 'En directo',
  'radio.error': 'No se pudo conectar con la emisora',
  'radio.volume': 'Volumen',
  'radio.source': 'Ver la emisora en Zeno.FM',

  'productForm.title': 'AGREGAR PRODUCTO:',
  'productForm.namePlaceholder': 'Producto...',
  'productForm.nameLabel': 'Nombre del producto',
  'productForm.nameError':
    "Digitar de 3 a 13 caracteres, letras, números, - ó '.",
  'productForm.pricePlaceholder': 'Precio...',
  'productForm.priceLabel': 'Precio del producto',
  'productForm.priceError':
    'Digitar número entero positivo, y menor a 99999.',
  'productForm.stockPlaceholder': 'Cantidad...',
  'productForm.stockLabel': 'Cantidad en stock',
  'productForm.stockError':
    'Digitar número entero entre 0 y 1000000.',
  'productForm.imagePlaceholder': 'Imagen-URL...',
  'productForm.imageLabel': 'URL de la imagen',
  'productForm.imageError': 'Por favor, introduce una URL válida.',
  'productForm.submit': 'Enviar',
  'productForm.submitAria': 'Enviar producto',
  'productForm.clean': 'Limpiar',
  'productForm.cleanAria': 'Limpiar formulario',

  'modal.title': 'ACTUALIZAR PRODUCTO',
  'modal.eyebrow': 'Editor de catálogo',
  'modal.text':
    'Ajusta los datos del producto. El stock se gestiona desde la tabla.',
  'modal.preview': 'Vista previa',
  'modal.saving': 'Guardando…',
  'modal.name': 'Nombre del producto:',
  'modal.price': 'Precio:',
  'modal.image': 'URL de la imagen:',
  'modal.update': 'Actualizar',
  'modal.close': 'Cerrar',
  'modal.discard':
    '¿Estás seguro de que deseas cerrar sin guardar los cambios?',
  'modal.discardTitle': '¿Descartar cambios?',
  'modal.discardConfirm': 'Sí, descartar',
  'modal.required': 'Todos los campos son obligatorios.',

  'alerts.added': 'El producto se ha añadido correctamente.',
  'alerts.updated': 'El producto se actualizó correctamente.',
  'alerts.deletedTitle': '¡Eliminado!',
  'alerts.deleted': 'El producto ha sido eliminado con éxito.',
  'alerts.confirmTitle': '¿Estás seguro?',
  'alerts.confirmText': '¡No podrás revertir esta acción!',
  'alerts.confirmDelete': 'Sí, eliminar',
  'alerts.addError': 'Hubo un problema al añadir el producto.',
  'alerts.updateError':
    'No se pudo actualizar el producto. Inténtalo de nuevo.',
  'alerts.deleteError':
    'Ocurrió un error al intentar eliminar el producto.',
  'alerts.nameExists': 'Ya existe un producto con ese nombre.',
  'alerts.imageExists': 'Ya existe un producto con esa imagen.',
  'alerts.stockError':
    'No se pudo actualizar el stock. Inténtalo de nuevo.',

  'auth.loginTitle': 'Ingresar',
  'auth.loginText': 'Usa tu email y contraseña para volver a tu cuenta.',
  'auth.loginSubmitting': 'Ingresando…',
  'auth.loginSubmit': 'Ingresar',
  'auth.noAccount': '¿No tienes cuenta?',
  'auth.createAccountLink': 'Crear una cuenta',
  'auth.registerTitle': 'Crear cuenta',
  'auth.registerText':
    'Solo necesitas un email y una contraseña de al menos 12 caracteres.',
  'auth.confirmPassword': 'Repite la contraseña',
  'auth.passwordHint': 'Mínimo 12 caracteres.',
  'auth.passwordMismatch': 'Las contraseñas no coinciden.',
  'auth.registerNoticeBefore':
    'No se pudo iniciar sesión automáticamente. Si ya tenías una cuenta, entra desde',
  'auth.registerNoticeAfter': 'con tu contraseña.',
  'auth.registerSubmitting': 'Creando cuenta…',
  'auth.registerSubmit': 'Crear cuenta',
  'auth.haveAccount': '¿Ya tienes cuenta?',
  'auth.oauthContinue': 'Continuar con {provider}',
  'auth.oauthDivider': 'o usa tu email',

  'account.title': 'Mi cuenta',
  'account.logout': 'Cerrar sesión',
  'account.loggingOut': 'Saliendo…',
  'account.logoutAll': 'Cerrar todas las sesiones',
  'account.loggingOutAll': 'Cerrando sesiones…',
  'account.logoutAllHint':
    'Cerrar todas las sesiones invalida también las de otros dispositivos.',
  'account.emailStatus': 'Verificación del email',
  'account.emailVerified': 'Verificado',
  'account.emailUnverified': 'Sin verificar',
  'account.verifyHint':
    'Confirma tu email para demostrar que la cuenta es tuya. El enlace caduca en 24 horas.',
  'account.resendVerification': 'Reenviar verificación',
  'account.resendingVerification': 'Enviando…',
  'account.resendSent': 'Te enviamos un enlace nuevo. Revisa tu correo.',

  'verify.title': 'Verificación de email',
  'verify.checking': 'Verificando tu email…',
  'verify.success': 'Tu email ya está verificado.',
  'verify.successText':
    'La cuenta quedó confirmada. Ya puedes usar la tienda con normalidad.',
  'verify.missingToken':
    'Este enlace no incluye un token de verificación. Pide uno nuevo desde tu cuenta.',
  'verify.goAccount': 'Ir a mi cuenta',
  'verify.goHome': 'Volver al inicio',

  'roles.user': 'Cliente',
  'roles.admin': 'Administrador',
  'roles.superadmin': 'Superusuario',

  'adminProducts.title': 'Administración de productos',
  'adminProducts.text':
    'Crea, edita y elimina productos del catálogo. Los clientes solo ven la tienda.',
  'adminProducts.add': 'Agregar producto',
  'adminProducts.closeForm': 'Cerrar formulario',
  'adminProducts.tableImage': 'Imagen',
  'adminProducts.tableName': 'Producto',
  'adminProducts.tablePrice': 'Precio',
  'adminProducts.tableStock': 'Stock',
  'adminProducts.tableActions': 'Acciones',

  'adminUsers.title': 'Usuarios',
  'adminUsers.text':
    'Cambia el rol de cada cuenta. La tienda siempre conserva al menos un superusuario.',
  'adminUsers.loading': 'Cargando usuarios…',
  'adminUsers.loadError':
    'No se pudieron cargar los usuarios. Inténtalo de nuevo.',
  'adminUsers.roleAria': 'Rol de {email}',
  'adminUsers.you': 'Tú',
  'adminUsers.save': 'Guardar',
  'adminUsers.saving': 'Guardando…',
  'adminUsers.saved': 'Guardado',
  'adminUsers.saveError': 'No se pudo guardar',

  'guard.checkingSession': 'Comprobando tu sesión…',
  'guard.sessionErrorTitle': 'No se pudo comprobar la sesión',
  'guard.sessionErrorText':
    'Puede que la API esté despertando. Inténtalo de nuevo en unos segundos.',
  'guard.restrictedTitle': 'Acceso restringido',
  'guard.restrictedText':
    'Tu cuenta no tiene permisos para entrar en esta sección.',

  'preferences.title': 'Ajustes',
  'preferences.text':
    'Elige el idioma, cómo se ve la tienda y cuántos productos quieres ver en cada página.',
  'preferences.language': 'Idioma',
  'preferences.languageSpanish': 'Español',
  'preferences.languageEnglish': 'English',
  'preferences.theme': 'Tema',
  'preferences.themeSystem': 'Sistema',
  'preferences.themeSystemHint': 'Sigue el tema configurado en tu dispositivo.',
  'preferences.themeLight': 'Claro',
  'preferences.themeDark': 'Oscuro',
  'preferences.itemsPerPage': 'Productos por página',
  'preferences.itemsOption': '{count} productos por página',
  'preferences.autoSave':
    'Los cambios se guardan automáticamente en este navegador.',

  'cart.title': 'Tu carrito',
  'cart.text': 'Revisa los productos y las cantidades antes de continuar.',
  'cart.empty': 'Tu carrito está vacío.',
  'cart.emptyHint': 'Añade productos desde el catálogo para verlos aquí.',
  'cart.browse': 'Explorar productos',
  'cart.add': 'Añadir al carrito',
  'cart.addAria': 'Añadir {name} al carrito',
  'cart.added': '{name} se añadió al carrito.',
  'cart.quantity': 'Cantidad',
  'cart.increase': 'Añadir una unidad de {name}',
  'cart.decrease': 'Quitar una unidad de {name}',
  'cart.remove': 'Quitar',
  'cart.removeAria': 'Quitar {name} del carrito',
  'cart.unitPrice': 'Precio unitario',
  'cart.lineTotal': 'Total de la línea',
  'cart.totalItemsOne': '1 unidad',
  'cart.totalItemsMany': '{count} unidades',
  'cart.total': 'Total',
  'cart.summary': 'Resumen',
  'cart.selection': 'Tu selección',
  'cart.live': 'En vivo',
  'cart.testBadge': 'Modo prueba',
  'cart.stockChecked': 'Comprobamos el stock antes de cobrar.',
  'cart.orderSaved': 'Tu pedido queda guardado en tu cuenta.',
  'cart.clear': 'Vaciar carrito',
  'cart.clearTitle': '¿Vaciar el carrito?',
  'cart.clearText': 'Se quitarán todos los productos del carrito.',
  'cart.clearConfirm': 'Sí, vaciar',
  'cart.continue': 'Seguir comprando',
  'cart.stockWarning': 'Unidades disponibles: {count}.',
  'cart.loading': 'Cargando carrito…',
  'cart.loadError': 'No se pudo cargar el carrito. Inténtalo de nuevo.',
  'cart.errorStock': 'Solo hay {count} unidades disponibles.',
  'cart.errorQuantityLimit': 'Máximo {max} unidades por producto.',
  'cart.errorProduct': 'Ese producto ya no está disponible.',
  'cart.errorNotInCart': 'Ese producto ya no está en el carrito.',
  'cart.errorUnauthorized': 'Tu sesión ha caducado. Inicia sesión de nuevo.',
  'cart.errorGeneric': 'No se pudo actualizar el carrito. Inténtalo de nuevo.',
  'cart.checkout': 'Finalizar compra',

  'checkout.processing': 'Preparando el pago…',
  'checkout.note':
    'Pago de prueba con Stripe. No se cobra dinero real y no se piden datos bancarios reales.',

  'orders.title': 'Mis pedidos',
  'orders.subtitle': 'Historial de tus compras.',
  'orders.empty': 'Todavía no tienes pedidos.',
  'orders.emptyHint': 'Cuando pagues un carrito aparecerá aquí.',
  'orders.order': 'Pedido',
  'orders.createdAt': 'Fecha',
  'orders.totalItems': 'Unidades',
  'orders.total': 'Total',
  'orders.view': 'Ver pedido',
  'orders.paidTitle': '¡Pago completado!',
  'orders.paidText':
    'Hemos recibido tu pago de prueba y el pedido está confirmado.',
  'orders.pendingTitle': 'Pedido pendiente',
  'orders.pendingText': 'El pago aún no se ha confirmado.',
  'orders.cancelledTitle': 'Pedido cancelado',
  'orders.cancelledText': 'Este pedido no se completó.',
  'orders.confirming': 'Confirmando el pago…',
  'orders.loading': 'Cargando pedidos…',
  'orders.loadError': 'No se pudo cargar el pedido.',
  'orders.backOrders': 'Ver mis pedidos',
  'orders.backAccount': 'Volver a mi cuenta',
  'orders.testMode': 'Pago de prueba: no se ha cobrado dinero real.',
  'orders.status.pending': 'Pendiente',
  'orders.status.paid': 'Pagado',
  'orders.status.cancelled': 'Cancelado',
  'orders.errorCartEmpty': 'Tu carrito está vacío.',
  'orders.errorStock': 'Un producto ya no tiene stock suficiente.',
  'orders.errorStockWithCount': 'Solo quedan {count} unidades de un producto.',
  'orders.errorNotConfigured':
    'Los pagos no están configurados en este entorno.',
  'orders.errorPayment': 'No se pudo iniciar el pago. Inténtalo de nuevo.',
  'orders.errorNotCompleted': 'El pago no se ha completado.',
  'orders.errorCancelled': 'Ese pedido ya está cancelado.',
  'orders.errorPaid': 'Ese pedido ya está pagado.',
  'orders.errorNotFound': 'Ese pedido no existe.',
  'orders.errorGeneric': 'No se pudo completar la operación.',

  'notFound.title': 'Página no encontrada',
  'notFound.text': 'La ruta que buscas no existe o cambió de sitio.',

  'errors.invalidCredentials': 'Email o contraseña incorrectos.',
  'errors.tooManyAttempts':
    'Demasiados intentos fallidos. Prueba de nuevo en {seconds} segundos.',
  'errors.rateLimited':
    'Demasiadas peticiones. Espera un momento e inténtalo otra vez.',
  'errors.invalidOrigin': 'La petición no viene de un origen permitido.',
  'errors.invalidAuthBody': 'Revisa el email y la contraseña.',
  'errors.unauthorized': 'Tu sesión ha caducado. Inicia sesión de nuevo.',
  'errors.invalidToken':
    'El enlace no es válido o ha caducado. Pide uno nuevo desde tu cuenta.',
  'errors.alreadyVerified': 'Ese email ya está verificado.',
  'errors.emailNotConfigured':
    'El envío de correos no está configurado en este entorno.',
  'errors.emailDeliveryFailed':
    'No se pudo enviar el correo de verificación. Inténtalo de nuevo.',
  'errors.emailCooldown':
    'Espera {seconds} segundos antes de pedir otro enlace de verificación.',
  'errors.generic': 'No se pudo completar la operación. Inténtalo de nuevo.',
  'errors.oauth.invalidState':
    'El acceso externo caducó o se abrió en otra pestaña. Inténtalo de nuevo.',
  'errors.oauth.accessDenied': 'Cancelaste el acceso en el proveedor.',
  'errors.oauth.missingCode':
    'El proveedor no devolvió el código de acceso. Inténtalo de nuevo.',
  'errors.oauth.exchangeFailed':
    'No se pudo completar el acceso con el proveedor. Inténtalo de nuevo.',
  'errors.oauth.profileFailed':
    'No se pudo leer tu perfil del proveedor. Inténtalo de nuevo.',
  'errors.oauth.emailUnverified':
    'El proveedor no ha verificado tu email, así que no podemos crear la cuenta.',
  'errors.oauth.emailMissing':
    'El proveedor no compartió un email. Usa otro método de acceso.',
  'errors.oauth.accountExists':
    'Ya existe una cuenta con ese email. Verifica tu email o entra con tu contraseña.',
  'errors.oauth.accountConflict':
    'Ese email ya está vinculado a otra cuenta. Entra con tu contraseña.',
  'errors.oauth.providerError':
    'El proveedor rechazó el acceso. Inténtalo de nuevo.',
  'errors.oauth.generic':
    'No se pudo completar el acceso con el proveedor. Inténtalo de nuevo.',

  'validation.email': 'Email inválido',
  'validation.passwordRequired': 'Escribe tu contraseña',
  'validation.passwordTooShort':
    'La contraseña debe tener al menos 12 caracteres',
  'validation.passwordTooLong':
    'La contraseña no puede superar 128 caracteres',
  'validation.generic': 'Revisa este campo.',
} as const

export type TranslationKey = keyof typeof es
