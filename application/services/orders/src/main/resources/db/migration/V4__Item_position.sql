-- Until now the item's position was stored in product_id, over the real product.
-- Keep the position in its own column. The product of old orders is lost.
alter table order_items add column item_position int default 0 not null;
update order_items set item_position = cast(product_id as integer);
