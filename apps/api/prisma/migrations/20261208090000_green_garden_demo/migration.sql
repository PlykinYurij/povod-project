INSERT INTO templates (id, category_id, title_ru, title_en)
VALUES ('green-garden', 'wedding', 'Зелёный сад', 'Green Garden');

INSERT INTO template_versions (id, template_id, schema_version, renderer_key, defaults_version, available_for_new_projects)
VALUES ('green-garden-v1', 'green-garden', 1, 'green-garden-v1', 1, false);
