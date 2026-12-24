alter table orders add column idempotency_key varchar(255);

-- Several orders may have no key. A key that is present can be used only once.
create unique index orders_idempotency_key on orders (idempotency_key);
