
import mongoose from 'mongoose';
import { envVars } from '../src/app/config/env.js';

async function verifyRelationships() {
  try {
    await mongoose.connect(envVars.MONGODB_URI);

    const db = mongoose.connection.db;

    if (!db) throw new Error('MongoDB connection unavailable');

    console.log('\n========== RELATIONSHIP VERIFICATION ==========\n');

    async function getIds(collection: string): Promise<Set<string>> {
      const docs = await db
        .collection(collection)
        .find({}, { projection: { id: 1 } })
        .toArray();

      return new Set(docs.map((doc) => String(doc.id)));
    }

    async function check(
      sourceCollection: string,
      sourceField: string,
      targetCollection: string,
      targetIds: Set<string>,
      optional = false,
    ) {
      const docs = await db
        .collection(sourceCollection)
        .find({}, { projection: { [sourceField]: 1, id: 1 } })
        .toArray();

      const references = docs.filter((doc) => {
        const value = doc[sourceField];
        return value !== null && value !== undefined && value !== '';
      });

      const missing = references.filter(
        (doc) => !targetIds.has(String(doc[sourceField])),
      );

      const skipped = docs.length - references.length;

      console.log(
        `${sourceCollection}.${sourceField} -> ${targetCollection}.id`,
      );
      console.log(`  Total documents: ${docs.length}`);
      console.log(`  References checked: ${references.length}`);
      console.log(`  Missing references: ${missing.length}`);
      if (optional) console.log(`  Empty/optional references: ${skipped}`);

      if (missing.length > 0) {
        console.log(
          '  Sample missing IDs:',
          missing.slice(0, 5).map((doc) => ({
            documentId: doc.id,
            referenceId: doc[sourceField],
          })),
        );
      }

      console.log(
        missing.length === 0 ? '  RESULT: PASS\n' : '  RESULT: FAIL\n',
      );
    }

    const users = await getIds('users');
    const categories = await getIds('categories');
    const products = await getIds('products');
    const colorVariants = await getIds('productcolorvariants');
    const orders = await getIds('orders');

    await check('products', 'categoryId', 'categories', categories);
    await check(
      'productcolorvariants',
      'productId',
      'products',
      products,
    );
    await check(
      'productsizevariants',
      'colorVariantId',
      'productcolorvariants',
      colorVariants,
    );

    await check('orders', 'userId', 'users', users, true);

    await check('orderitems', 'orderId', 'orders', orders);
    await check('orderitems', 'productId', 'products', products);

    await check('carts', 'userId', 'users', users, true);
    await check('carts', 'productId', 'products', products);

    await check('wishlists', 'userId', 'users', users);
    await check('wishlists', 'productId', 'products', products);

    await check('reviews', 'userId', 'users', users, true);
    await check('reviews', 'productId', 'products', products);

    console.log('========== VERIFICATION FINISHED ==========');
  } catch (error) {
    console.error('Verification failed:', error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

verifyRelationships();
