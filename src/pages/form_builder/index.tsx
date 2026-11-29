import { useState, useCallback, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "../../contexts/store";
import { forms } from "../../contexts/forms";
import { create_form } from "../../contexts/forms/functions/create";
import { list_forms } from "../../contexts/forms/functions/list";
import { update_form } from "../../contexts/forms/functions/update";
import { delete_form } from "../../contexts/forms/functions/delete";
import type { FormDef, FormLayout } from "./types";
import type { Sheet } from "../../contexts/sheets/objects";
import Header from "../../components/header";
import Button from "../../components/Button";
import Input from "../../components/input";
import { Dialog } from "../../components/Dialog";
import * as motion from "motion/react-client";
import {
  IconPlus,
  IconForms,
  IconCheck,
  IconEye,
  IconArrowLeft,
  IconTable,
  IconSearch,
} from "@tabler/icons-react";
import { EASE } from "./constants";
import {
  generateId,
  sheetToFormFields,
  loadResponses,
  newRow,
  getRows,
  flattenRows,
  normalizeForm,
} from "./utils";
import { FormsFilterBar } from "./components/FormsFilterBar";
import { ResponsesView } from "./components/ResponsesView";
import { GenerateFromSheetDialog } from "./components/GenerateFromSheetDialog";
import { InlineFormName } from "./components/InlineFormName";
import { FormCard } from "./components/FormCard";
import { FormPreviewDialog } from "./components/FormPreviewDialog";
import { FormDesigner } from "./components/designer/FormDesigner";

function FormBuilder() {
  let dispatch = useDispatch<AppDispatch>();
  let { list: formsList, active: activeForm } = useSelector(
    (s: RootState) => s.forms,
  );
  let [createOpen, setCreateOpen] = useState(false);
  let [generateOpen, setGenerateOpen] = useState(false);
  let [formName, setFormName] = useState("");
  let [previewOpen, setPreviewOpen] = useState(false);
  let [activeTab, setActiveTab] = useState<"fields" | "responses">("fields");
  let [responseCounts, setResponseCounts] = useState<Record<string, number>>(
    {},
  );
  let [searchForms, setSearchForms] = useState("");
  let [layoutFilter, setLayoutFilter] = useState<FormLayout | "all">("all");
  let [responseFilter, setResponseFilter] = useState<
    "all" | "has_responses" | "no_responses"
  >("all");

  useEffect(() => {
    dispatch(list_forms());
  }, []);

  useEffect(() => {
    (async () => {
      let counts: Record<string, number> = {};
      for (let form of formsList) {
        let r = await loadResponses(form.id);
        counts[form.id] = r.length;
      }
      setResponseCounts(counts);
    })();
  }, [formsList]);

  let generateFromSheet = (sheet: Sheet) => {
    let fields = sheetToFormFields(sheet);
    let form: FormDef = {
      id: generateId(),
      name: sheet.name,
      layout: "basic",
      fields,
      rows:
        fields.length > 0 ? fields.map((field) => newRow([field])) : [newRow()],
      createdAt: new Date().toISOString(),
    };
    dispatch(create_form(form));
    dispatch(forms.actions.set_active(form));
    setGenerateOpen(false);
  };

  let createForm = () => {
    if (!formName.trim()) return;
    let form: FormDef = {
      id: generateId(),
      name: formName.trim(),
      layout: "basic",
      fields: [],
      rows: [newRow()],
      createdAt: new Date().toISOString(),
    };
    dispatch(create_form(form));
    dispatch(forms.actions.set_active(form));
    setFormName("");
    setCreateOpen(false);
  };

  let updateActiveForm = useCallback(
    (updater: (f: FormDef) => FormDef) => {
      if (!activeForm) return;
      let next = updater(activeForm);
      dispatch(update_form(next));
    },
    [activeForm, dispatch],
  );

  let handleDeleteForm = (formId: string) => {
    dispatch(delete_form(formId));
  };

  let duplicateForm = (form: FormDef) => {
    let rows = getRows(form).map((row) =>
      newRow(row.fields.map((field) => ({ ...field, id: generateId() }))),
    );
    let copy: FormDef = {
      ...form,
      id: generateId(),
      name: form.name + " (copy)",
      layout: form.layout ?? "basic",
      rows,
      fields: flattenRows(rows),
      createdAt: new Date().toISOString(),
    };
    dispatch(create_form(copy));
    dispatch(forms.actions.set_active(copy));
  };

  if (activeForm) {
    return (
      <>
        <main className="relative">
          <Header>
            <div className="flex items-center gap-3">
              <button
                className="flex items-center gap-1.5 text-sm text-support-400 hover:text-support-200 transition-colors cursor-pointer"
                onClick={() => {
                  dispatch(forms.actions.clear_active());
                  setActiveTab("fields");
                }}
                aria-label="Back to forms list"
              >
                <IconArrowLeft size={16} />
                Forms
              </button>
              <span className="text-support-600">/</span>
              <InlineFormName
                name={activeForm.name}
                onChange={(name) => updateActiveForm((f) => ({ ...f, name }))}
              />
              <span className="text-[10px] text-support-600">
                {activeForm.fields.length} field
                {activeForm.fields.length !== 1 ? "s" : ""}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center bg-hover-subtle/50 rounded-lg p-0.5">
                <button
                  className={`px-3 py-1.5 text-[11px] font-medium rounded-md transition-all duration-150 cursor-pointer ${
                    activeTab === "fields"
                      ? "bg-dark-900 text-support-100 shadow-sm"
                      : "text-support-500 hover:text-support-300"
                  }`}
                  onClick={() => setActiveTab("fields")}
                >
                  Designer
                </button>
                <button
                  className={`px-3 py-1.5 text-[11px] font-medium rounded-md transition-all duration-150 cursor-pointer flex items-center gap-1.5 ${
                    activeTab === "responses"
                      ? "bg-dark-900 text-support-100 shadow-sm"
                      : "text-support-500 hover:text-support-300"
                  }`}
                  onClick={() => setActiveTab("responses")}
                >
                  Responses
                  {activeForm && (responseCounts[activeForm.id] ?? 0) > 0 && (
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-primary-600/15 text-primary-400">
                      {responseCounts[activeForm.id]}
                    </span>
                  )}
                </button>
              </div>
              <Button
                variant="outlined"
                size="sm"
                icon={<IconEye size={16} />}
                onClick={() => setPreviewOpen(true)}
              >
                Preview
              </Button>
            </div>
          </Header>

          {activeTab === "fields" ? (
            <FormDesigner form={activeForm} onUpdate={updateActiveForm} />
          ) : (
            <div className="pt-18 max-w-5xl mx-auto px-6">
              <ResponsesView
                formId={activeForm.id}
                fields={activeForm.fields}
              />
            </div>
          )}
        </main>

        <FormPreviewDialog
          open={previewOpen}
          onClose={() => setPreviewOpen(false)}
          form={activeForm}
        />
      </>
    );
  }

  return (
    <div>
      <Header>
        <div className="flex items-center gap-3">
          <h1 className="text-sm font-medium">Forms</h1>
          {formsList.length > 0 && (
            <span className="text-[11px] text-support-500">
              {formsList.length}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {formsList.length > 3 && (
            <div className="relative">
              <IconSearch
                size={13}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-support-600 pointer-events-none"
              />
              <input
                value={searchForms}
                onChange={(e) => setSearchForms(e.target.value)}
                placeholder="Search forms"
                className="h-8 w-36 pl-7 pr-2 text-xs rounded-md border border-border-main bg-transparent text-support-200 placeholder:text-support-500 focus:outline-none focus:border-primary-600/50 focus:w-48 transition-all duration-200"
              />
            </div>
          )}
          <Button
            variant="outlined"
            size="sm"
            icon={<IconTable size={16} />}
            onClick={() => setGenerateOpen(true)}
          >
            Generate from sheet
          </Button>
          <Button
            size="sm"
            icon={<IconPlus size={16} />}
            onClick={() => setCreateOpen(true)}
          >
            New form
          </Button>
        </div>
      </Header>

      <Dialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="New Form"
        widthClass="w-80"
      >
        <div className="flex flex-col gap-3 px-6">
          <Input
            label="Form name"
            value={formName}
            onChange={(e) => setFormName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.nativeEvent.isComposing) createForm();
            }}
          />
          <Button
            className="w-full"
            icon={<IconCheck size={18} />}
            onClick={createForm}
            disabled={!formName.trim()}
          >
            Create
          </Button>
        </div>
      </Dialog>

      <GenerateFromSheetDialog
        open={generateOpen}
        onClose={() => setGenerateOpen(false)}
        onSelect={generateFromSheet}
      />

      <div className="px-8 pt-[112px] pb-12 max-w-[1400px]">
        {formsList.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: EASE }}
            className="flex flex-col items-center justify-center py-32 gap-4"
          >
            <div className="p-4 rounded-lg bg-hover-subtle border border-border-main">
              <IconForms size={28} className="text-support-500" />
            </div>
            <div className="text-center">
              <p className="text-sm text-support-300">No forms yet</p>
              <p className="text-xs text-support-500 mt-1">
                Create a form to start collecting data
              </p>
            </div>
            <Button
              size="sm"
              icon={<IconPlus size={16} />}
              onClick={() => setCreateOpen(true)}
            >
              Create form
            </Button>
          </motion.div>
        ) : (
          <>
            <FormsFilterBar
              formsList={formsList}
              responseCounts={responseCounts}
              layoutFilter={layoutFilter}
              onLayoutFilter={setLayoutFilter}
              responseFilter={responseFilter}
              onResponseFilter={setResponseFilter}
            />
            {(() => {
              let filtered = formsList
                .filter(
                  (f) =>
                    !searchForms.trim() ||
                    f.name.toLowerCase().includes(searchForms.toLowerCase()),
                )
                .filter(
                  (f) =>
                    layoutFilter === "all" ||
                    (f.layout ?? "basic") === layoutFilter,
                )
                .filter((f) => {
                  if (responseFilter === "all") return true;
                  let count = responseCounts[f.id] ?? 0;
                  return responseFilter === "has_responses"
                    ? count > 0
                    : count === 0;
                });

              if (filtered.length === 0) {
                return (
                  <div className="flex flex-col items-center justify-center py-20 gap-3">
                    <IconSearch size={24} className="text-support-600" />
                    <p className="text-sm text-support-400">
                      No forms match filters
                    </p>
                    <button
                      className="text-xs text-primary-400 hover:text-primary-300 cursor-pointer"
                      onClick={() => {
                        setSearchForms("");
                        setLayoutFilter("all");
                        setResponseFilter("all");
                      }}
                    >
                      Clear filters
                    </button>
                  </div>
                );
              }

              return (
                <div className="grid grid-cols-[repeat(auto-fill,minmax(16rem,1fr))] gap-3">
                  {filtered.map((form, i) => (
                    <FormCard
                      key={form.id}
                      form={form}
                      index={i}
                      responseCount={responseCounts[form.id] ?? 0}
                      onSelect={() =>
                        dispatch(forms.actions.set_active(normalizeForm(form)))
                      }
                      onDuplicate={() => duplicateForm(form)}
                      onDelete={() => handleDeleteForm(form.id)}
                    />
                  ))}
                </div>
              );
            })()}
          </>
        )}
      </div>
    </div>
  );
}

export default FormBuilder;
