use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("endpoints", |table| {
            table.id();
            table.string("name");
            table.string("url");
            table.string("secret");
            table.boolean("active").default(true);
            table.timestamps();
        })
        .await?;

    tx.schema()
        .create("events", |table| {
            table.id();
            table.json("payload");
            table.timestamps();
        })
        .await?;

    tx.schema()
        .create("deliveries", |table| {
            table.id();
            table.foreign_id("event_id").constrained().cascade_on_delete();
            table.foreign_id("endpoint_id").constrained().cascade_on_delete();
            table.string("status").default("pending");
            table.big_integer("attempts").default(0);
            table.big_integer("response_status").nullable();
            table.text("error").nullable();
            table.timestamp("last_attempt_at").nullable();
            table.timestamps();

            table.index(["event_id"]);
            table.index(["endpoint_id", "status"]);
        })
        .await
}
