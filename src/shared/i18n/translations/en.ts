import type { TranslationKey } from './es'

/** Diccionario inglés. El tipo obliga a cubrir todas las claves de `es`. */
export const en: Record<TranslationKey, string> = {
  'app.title': 'AluraGeek Challenge',

  'common.loading': 'Loading…',
  'common.loadingProducts': 'Loading products',
  'common.retry': 'Try again',
  'common.close': 'Close',
  'common.cancel': 'Cancel',
  'common.accept': 'OK',
  'common.success': 'Success!',
  'common.error': 'Error!',
  'common.save': 'Save',
  'common.saving': 'Saving…',
  'common.saved': 'Saved',
  'common.backHome': 'Back to home',
  'common.backCatalog': 'Back to catalog',
  'common.email': 'Email',
  'common.password': 'Password',
  'common.role': 'Role',
  'common.memberSince': 'Member since',

  'language.label': 'Language',
  'language.es': 'Spanish',
  'language.en': 'English',

  'header.brandAria': 'AluraGeek, go to home',
  'header.navAria': 'Account',
  'header.cart': 'Cart',
  'header.cartWithCount': 'Cart, {count} items',
  'header.preferences': 'Settings',
  'header.admin': 'Admin',
  'header.users': 'Users',
  'header.logout': 'Sign out',
  'header.loggingOut': 'Signing out…',
  'header.login': 'Sign in',
  'header.register': 'Create account',

  'footer.credit': 'Developed by Alejandro Corrales M.',

  'catalog.title': 'MY PRODUCTS:',
  'catalog.stock': 'In stock:',
  'catalog.empty': 'No items found.',
  'catalog.connectionError':
    'Could not connect to the API. Is the API running on port 4000?',
  'catalog.searchPlaceholder': 'Search...',
  'catalog.searchAria': 'Search products',
  'catalog.paginationAria': 'Product pagination',
  'catalog.previousPage': 'Previous page',
  'catalog.nextPage': 'Next page',
  'catalog.expandImage': 'Enlarge image of {name}',
  'catalog.edit': 'Edit',
  'catalog.delete': 'Delete',
  'catalog.lightboxAria': 'Image of {name}',
  'catalog.closeImage': 'Close enlarged image',

  'speaker.enable': 'Enable speech',
  'speaker.mute': 'Mute speech',
  'speaker.downloading': 'Downloading natural voice… {percent}%',
  'speaker.preparing': 'Preparing natural voice…',
  'speaker.unavailable': 'Natural voice unavailable: using the system voice',
  'speaker.onAlt': 'Speech on',
  'speaker.offAlt': 'Speech off',

  'productForm.title': 'ADD PRODUCT:',
  'productForm.namePlaceholder': 'Product...',
  'productForm.nameLabel': 'Product name',
  'productForm.nameError':
    "Enter 3 to 13 characters: letters, numbers, - or '.",
  'productForm.pricePlaceholder': 'Price...',
  'productForm.priceLabel': 'Product price',
  'productForm.priceError':
    'Enter a positive whole number less than 99999.',
  'productForm.imagePlaceholder': 'Image URL...',
  'productForm.imageLabel': 'Product image URL',
  'productForm.imageError': 'Please enter a valid URL.',
  'productForm.submit': 'Submit',
  'productForm.submitAria': 'Submit product',
  'productForm.clean': 'Clear',
  'productForm.cleanAria': 'Clear form',

  'modal.title': 'UPDATE PRODUCT',
  'modal.name': 'Product name:',
  'modal.price': 'Price:',
  'modal.image': 'Image URL:',
  'modal.update': 'Update',
  'modal.close': 'Close',
  'modal.discard':
    'Are you sure you want to close without saving your changes?',
  'modal.required': 'All fields are required.',

  'alerts.added': 'The product was added successfully.',
  'alerts.updated': 'The product was updated successfully.',
  'alerts.deletedTitle': 'Deleted!',
  'alerts.deleted': 'The product was deleted successfully.',
  'alerts.confirmTitle': 'Are you sure?',
  'alerts.confirmText': 'You will not be able to undo this action!',
  'alerts.confirmDelete': 'Yes, delete',
  'alerts.addError': 'There was a problem adding the product.',
  'alerts.updateError': 'The product could not be updated. Try again.',
  'alerts.deleteError': 'There was an error deleting the product.',

  'auth.loginTitle': 'Sign in',
  'auth.loginText': 'Use your email and password to return to your account.',
  'auth.loginSubmitting': 'Signing in…',
  'auth.loginSubmit': 'Sign in',
  'auth.noAccount': "Don't have an account?",
  'auth.createAccountLink': 'Create an account',
  'auth.registerTitle': 'Create account',
  'auth.registerText':
    'You only need an email and a password of at least 12 characters.',
  'auth.confirmPassword': 'Repeat password',
  'auth.passwordHint': 'At least 12 characters.',
  'auth.passwordMismatch': 'Passwords do not match.',
  'auth.registerNoticeBefore':
    'We could not sign you in automatically. If you already had an account, sign in from',
  'auth.registerNoticeAfter': 'with your password.',
  'auth.registerSubmitting': 'Creating account…',
  'auth.registerSubmit': 'Create account',
  'auth.haveAccount': 'Already have an account?',
  'auth.oauthContinue': 'Continue with {provider}',
  'auth.oauthDivider': 'or use your email',

  'account.title': 'My account',
  'account.logout': 'Sign out',
  'account.loggingOut': 'Signing out…',
  'account.logoutAll': 'Sign out everywhere',
  'account.loggingOutAll': 'Signing out everywhere…',
  'account.logoutAllHint':
    'Signing out everywhere also invalidates sessions on other devices.',
  'account.emailStatus': 'Email verification',
  'account.emailVerified': 'Verified',
  'account.emailUnverified': 'Unverified',
  'account.verifyHint':
    'Confirm your email to prove the account is yours. The link expires in 24 hours.',
  'account.resendVerification': 'Resend verification',
  'account.resendingVerification': 'Sending…',
  'account.resendSent': 'We sent a new link. Check your inbox.',

  'verify.title': 'Email verification',
  'verify.checking': 'Verifying your email…',
  'verify.success': 'Your email is now verified.',
  'verify.successText':
    'The account is confirmed. You can now use the store normally.',
  'verify.missingToken':
    'This link has no verification token. Request a new one from your account.',
  'verify.goAccount': 'Go to my account',
  'verify.goHome': 'Back to home',

  'roles.user': 'Customer',
  'roles.admin': 'Administrator',
  'roles.superadmin': 'Superadmin',

  'adminProducts.title': 'Product administration',
  'adminProducts.text':
    'Create, edit, and delete catalog products. Customers only see the store.',

  'adminUsers.title': 'Users',
  'adminUsers.text':
    "Change each account's role. The store always keeps at least one superadmin.",
  'adminUsers.loading': 'Loading users…',
  'adminUsers.loadError': 'Users could not be loaded. Try again.',
  'adminUsers.roleAria': 'Role of {email}',
  'adminUsers.you': 'You',
  'adminUsers.save': 'Save',
  'adminUsers.saving': 'Saving…',
  'adminUsers.saved': 'Saved',
  'adminUsers.saveError': 'Could not save',

  'guard.checkingSession': 'Checking your session…',
  'guard.sessionErrorTitle': 'Could not check your session',
  'guard.sessionErrorText':
    'The API may be waking up. Try again in a few seconds.',
  'guard.restrictedTitle': 'Restricted access',
  'guard.restrictedText':
    'Your account does not have permission to access this section.',

  'preferences.title': 'Settings',
  'preferences.text':
    'Choose how the store looks and how many products to show per page.',
  'preferences.theme': 'Theme',
  'preferences.themeSystem': 'System',
  'preferences.themeSystemHint':
    'Follows the theme configured on your device.',
  'preferences.themeLight': 'Light',
  'preferences.themeDark': 'Dark',
  'preferences.itemsPerPage': 'Products per page',
  'preferences.itemsOption': '{count} products per page',
  'preferences.autoSave':
    'Changes are saved automatically in this browser.',

  'cart.title': 'Your cart',
  'cart.text': 'Review the products and quantities before continuing.',
  'cart.empty': 'Your cart is empty.',
  'cart.emptyHint': 'Add products from the catalog to see them here.',
  'cart.browse': 'Browse products',
  'cart.add': 'Add to cart',
  'cart.addAria': 'Add {name} to cart',
  'cart.added': '{name} was added to your cart.',
  'cart.addedSpeech': 'Product added to cart',
  'cart.quantity': 'Quantity',
  'cart.increase': 'Add one unit of {name}',
  'cart.decrease': 'Remove one unit of {name}',
  'cart.remove': 'Remove',
  'cart.removeAria': 'Remove {name} from cart',
  'cart.unitPrice': 'Unit price',
  'cart.lineTotal': 'Line total',
  'cart.totalItems': '{count} items',
  'cart.total': 'Total',
  'cart.summary': 'Summary',
  'cart.clear': 'Empty cart',
  'cart.clearTitle': 'Empty the cart?',
  'cart.clearText': 'All products will be removed from your cart.',
  'cart.clearConfirm': 'Yes, empty it',
  'cart.continue': 'Continue shopping',
  'cart.stockWarning': 'Only {count} units are available.',
  'cart.loading': 'Loading cart…',
  'cart.loadError': 'Could not load the cart. Please try again.',
  'cart.errorStock': 'Only {count} units are available.',
  'cart.errorQuantityLimit': 'Maximum {max} units per product.',
  'cart.errorProduct': 'That product is no longer available.',
  'cart.errorNotInCart': 'That product is no longer in your cart.',
  'cart.errorUnauthorized': 'Your session expired. Please sign in again.',
  'cart.errorGeneric': 'Could not update the cart. Please try again.',
  'cart.checkout': 'Checkout',

  'checkout.processing': 'Preparing payment…',
  'checkout.note':
    'Stripe test payment. No real money is charged and no real bank details are requested.',

  'orders.title': 'My orders',
  'orders.subtitle': 'Your purchase history.',
  'orders.empty': 'You have no orders yet.',
  'orders.emptyHint': 'Once you pay for a cart, it will appear here.',
  'orders.order': 'Order',
  'orders.createdAt': 'Date',
  'orders.totalItems': 'Items',
  'orders.total': 'Total',
  'orders.view': 'View order',
  'orders.paidTitle': 'Payment complete!',
  'orders.paidText':
    'We received your test payment and the order is confirmed.',
  'orders.pendingTitle': 'Order pending',
  'orders.pendingText': 'The payment has not been confirmed yet.',
  'orders.cancelledTitle': 'Order cancelled',
  'orders.cancelledText': 'This order was not completed.',
  'orders.confirming': 'Confirming payment…',
  'orders.loading': 'Loading orders…',
  'orders.loadError': 'Could not load the order.',
  'orders.backOrders': 'View my orders',
  'orders.backAccount': 'Back to my account',
  'orders.testMode': 'Test payment: no real money was charged.',
  'orders.status.pending': 'Pending',
  'orders.status.paid': 'Paid',
  'orders.status.cancelled': 'Cancelled',
  'orders.errorCartEmpty': 'Your cart is empty.',
  'orders.errorStock': 'A product no longer has enough stock.',
  'orders.errorStockWithCount': 'Only {count} units of a product are left.',
  'orders.errorNotConfigured':
    'Payments are not configured in this environment.',
  'orders.errorPayment': 'Could not start the payment. Please try again.',
  'orders.errorNotCompleted': 'The payment was not completed.',
  'orders.errorCancelled': 'That order is already cancelled.',
  'orders.errorPaid': 'That order is already paid.',
  'orders.errorNotFound': 'That order does not exist.',
  'orders.errorGeneric': 'Could not complete the operation.',

  'notFound.title': 'Page not found',
  'notFound.text':
    'The route you are looking for does not exist or has moved.',

  'errors.invalidCredentials': 'Incorrect email or password.',
  'errors.tooManyAttempts':
    'Too many failed attempts. Try again in {seconds} seconds.',
  'errors.rateLimited': 'Too many requests. Wait a moment and try again.',
  'errors.invalidOrigin': 'The request does not come from an allowed origin.',
  'errors.invalidAuthBody': 'Check your email and password.',
  'errors.unauthorized': 'Your session has expired. Sign in again.',
  'errors.invalidToken':
    'The link is invalid or has expired. Request a new one from your account.',
  'errors.alreadyVerified': 'That email is already verified.',
  'errors.emailNotConfigured':
    'Email delivery is not configured in this environment.',
  'errors.emailDeliveryFailed':
    'The verification email could not be sent. Try again.',
  'errors.emailCooldown':
    'Wait {seconds} seconds before requesting another verification link.',
  'errors.generic': 'The operation could not be completed. Try again.',
  'errors.oauth.invalidState':
    'The external sign-in expired or was opened in another tab. Try again.',
  'errors.oauth.accessDenied': 'You cancelled access at the provider.',
  'errors.oauth.missingCode':
    'The provider did not return an access code. Try again.',
  'errors.oauth.exchangeFailed':
    'Could not complete sign-in with the provider. Try again.',
  'errors.oauth.profileFailed':
    'Could not read your profile from the provider. Try again.',
  'errors.oauth.emailUnverified':
    'The provider has not verified your email, so we cannot create the account.',
  'errors.oauth.emailMissing':
    'The provider did not share an email. Use another sign-in method.',
  'errors.oauth.accountExists':
    'An account with that email already exists. Verify your email or sign in with your password.',
  'errors.oauth.accountConflict':
    'That email is already linked to another account. Sign in with your password.',
  'errors.oauth.providerError':
    'The provider rejected the sign-in. Try again.',
  'errors.oauth.generic':
    'Could not complete sign-in with the provider. Try again.',

  'validation.email': 'Invalid email',
  'validation.passwordRequired': 'Enter your password',
  'validation.passwordTooShort':
    'Password must be at least 12 characters',
  'validation.passwordTooLong': 'Password cannot exceed 128 characters',
  'validation.generic': 'Check this field.',
}
