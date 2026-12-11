INSERT INTO templates (id, category_id, title_ru, title_en)
VALUES ('warm-portrait', 'wedding', 'Тёплый кадр', 'Warm Portrait');

INSERT INTO template_versions (id, template_id, schema_version, renderer_key, defaults_version, available_for_new_projects)
VALUES ('warm-portrait-v1', 'warm-portrait', 1, 'warm-portrait-v1', 1, true);
